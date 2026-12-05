import "server-only";
import { sql, tx } from "@/lib/db";
import { purge } from "./purge";
import { cleanHandle, like, uniqueHandle } from "./common";

export type ProductSort = "updated" | "title" | "price" | "stock" | "sold" | "newest";
export type ProductStatusFilter = "" | "ACTIVE" | "DRAFT" | "ARCHIVED";
export type StockFilter = "" | "out" | "low";

export interface ProductListRow {
  id: string;
  numericId: string;
  handle: string;
  title: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  vendor: string;
  productType: string;
  image: string;
  minPrice: number;
  maxPrice: number;
  stock: number;
  totalStock: number;
  variants: number;
  variantsCount: number;
  sold: number;
  collections: string[];
  updatedAt: string;
  createdAt: string;
  onSale: boolean;
  single?: { variantId: string; price: number; stock: number };
}

export async function collectionOptions(): Promise<{ handle: string; title: string }[]> {
  return sql<{ handle: string; title: string }>("SELECT handle, title FROM collections ORDER BY lower(title) ASC");
}

export async function listProductsV2(opts: {
  q?: string;
  status?: string;
  collection?: string;
  stock?: StockFilter;
  sort?: ProductSort;
  page?: number;
  perPage?: number;
  limit?: number;
  offset?: number;
} = {}): Promise<{
  rows: ProductListRow[];
  products: ProductListRow[];
  total: number;
  counts: { all: number; ACTIVE: number; DRAFT: number; ARCHIVED: number; active: number; draft: number; archived: number };
}> {
  const limit = Math.min(200, Math.max(1, opts.perPage ?? opts.limit ?? 24));
  const page = Math.max(1, opts.page ?? 1);
  const offset = opts.offset ?? (page - 1) * limit;
  const where: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  const stNorm = String(opts.status || "").toLowerCase();
  if (["active", "draft", "archived"].includes(stNorm)) {
    where.push(`p.status = $${i++}`);
    params.push(stNorm);
  }
  if (opts.collection?.trim()) {
    where.push(`EXISTS (SELECT 1 FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = p.id AND c.handle = $${i++})`);
    params.push(opts.collection.trim());
  }
  if (opts.stock === "out") {
    where.push(`COALESCE((SELECT sum(v.inventory_qty) FROM variants v WHERE v.product_id = p.id), 0) <= 0`);
  } else if (opts.stock === "low") {
    where.push(`COALESCE((SELECT sum(v.inventory_qty) FROM variants v WHERE v.product_id = p.id), 0) BETWEEN 1 AND 5`);
  }
  if (opts.q?.trim()) {
    where.push(`(p.title ILIKE $${i} OR p.handle ILIKE $${i} OR p.vendor ILIKE $${i} OR EXISTS (SELECT 1 FROM variants v2 WHERE v2.product_id = p.id AND v2.sku ILIKE $${i}))`);
    params.push(like(opts.q.trim()));
    i++;
  }
  const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const orderSql =
    opts.sort === "title"
      ? "lower(p.title) ASC"
      : opts.sort === "newest"
        ? "p.created_at DESC, p.id DESC"
        : opts.sort === "price"
          ? "min_price ASC, p.id DESC"
          : opts.sort === "stock"
            ? "total_stock ASC, p.id DESC"
            : "p.updated_at DESC, p.id DESC";

  const [rows, totalRows, countRows] = await Promise.all([
    sql<{
      id: string;
      handle: string;
      title: string;
      status: string;
      vendor: string;
      product_type: string;
      updated_at: Date;
      created_at: Date;
      on_sale: boolean;
      image: string;
      min_price: string;
      max_price: string;
      total_stock: string;
      variants_count: string;
      single_vid: string | null;
      single_price: string | null;
      single_stock: string | null;
      collections: string[];
    }>(
      `SELECT p.id::text, p.handle, p.title, p.status, p.vendor, p.product_type, p.updated_at, p.created_at,
              EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.compare_at_price > v.price) AS on_sale,
              COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image,
              COALESCE((SELECT min(v.price) FROM variants v WHERE v.product_id = p.id), 0)::text AS min_price,
              COALESCE((SELECT max(v.price) FROM variants v WHERE v.product_id = p.id), 0)::text AS max_price,
              COALESCE((SELECT sum(v.inventory_qty) FROM variants v WHERE v.product_id = p.id), 0)::text AS total_stock,
              (SELECT count(*)::text FROM variants v WHERE v.product_id = p.id) AS variants_count,
              (SELECT v.id::text FROM variants v WHERE v.product_id = p.id ORDER BY v.position LIMIT 1) AS single_vid,
              (SELECT v.price::text FROM variants v WHERE v.product_id = p.id ORDER BY v.position LIMIT 1) AS single_price,
              (SELECT v.inventory_qty::text FROM variants v WHERE v.product_id = p.id ORDER BY v.position LIMIT 1) AS single_stock,
              COALESCE((SELECT array_agg(c.title ORDER BY c.title) FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = p.id), '{}') AS collections
         FROM products p
         ${wSql}
        ORDER BY ${orderSql}
        LIMIT $${i++} OFFSET $${i++}`,
      [...params, limit, offset],
    ),
    sql<{ n: string }>(`SELECT count(*)::text AS n FROM products p ${wSql}`, params),
    sql<{ status: string; n: string }>("SELECT status, count(*)::text AS n FROM products GROUP BY status"),
  ]);

  const counts = { all: 0, ACTIVE: 0, DRAFT: 0, ARCHIVED: 0, active: 0, draft: 0, archived: 0 };
  for (const r of countRows) {
    const n = Number(r.n || 0);
    counts.all += n;
    if (r.status === "active") {
      counts.active = n;
      counts.ACTIVE = n;
    } else if (r.status === "draft") {
      counts.draft = n;
      counts.DRAFT = n;
    } else if (r.status === "archived") {
      counts.archived = n;
      counts.ARCHIVED = n;
    }
  }

  const mapped: ProductListRow[] = rows.map((r) => {
    const vc = Number(r.variants_count || 0);
    const st = Number(r.total_stock || 0);
    const upStatus = (r.status.toUpperCase() as "ACTIVE" | "DRAFT" | "ARCHIVED") || "DRAFT";
    return {
      id: r.id,
      numericId: r.id,
      handle: r.handle,
      title: r.title,
      status: upStatus,
      vendor: r.vendor,
      productType: r.product_type,
      image: r.image,
      minPrice: Number(r.min_price || 0),
      maxPrice: Number(r.max_price || 0),
      stock: st,
      totalStock: st,
      variants: vc,
      variantsCount: vc,
      sold: 0,
      collections: r.collections || [],
      updatedAt: r.updated_at.toISOString(),
      createdAt: r.created_at.toISOString(),
      onSale: Boolean(r.on_sale),
      ...(vc === 1 && r.single_vid
        ? { single: { variantId: r.single_vid, price: Number(r.single_price || 0), stock: Number(r.single_stock || 0) } }
        : {}),
    };
  });

  return { rows: mapped, products: mapped, total: Number(totalRows[0]?.n || 0), counts };
}

export interface StockVariantRow {
  variantId: string;
  productId: string;
  productTitle: string;
  productHandle: string;
  status: string;
  variantTitle: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  inventoryQty: number;
  trackInventory: boolean;
  image: string;
}

export async function listStockVariants(opts: { q?: string; filter?: "all" | "low" | "out" } = {}): Promise<StockVariantRow[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  let i = 1;
  if (opts.filter === "out") where.push("v.inventory_qty <= 0");
  else if (opts.filter === "low") where.push("v.inventory_qty BETWEEN 1 AND 5");
  if (opts.q?.trim()) {
    where.push(`(p.title ILIKE $${i} OR v.title ILIKE $${i} OR v.sku ILIKE $${i})`);
    params.push(like(opts.q.trim()));
    i++;
  }
  const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = await sql<{
    variant_id: string;
    product_id: string;
    product_title: string;
    product_handle: string;
    status: string;
    variant_title: string;
    sku: string;
    price: string;
    compare_at_price: string | null;
    inventory_qty: number;
    track_inventory: boolean;
    image: string;
  }>(
    `SELECT v.id::text AS variant_id, p.id::text AS product_id, p.title AS product_title, p.handle AS product_handle,
            p.status, v.title AS variant_title, v.sku, v.price::text, v.compare_at_price::text, v.inventory_qty, v.track_inventory,
            COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
       FROM variants v
       JOIN products p ON p.id = v.product_id
       ${wSql}
      ORDER BY v.inventory_qty ASC, p.title ASC, v.position ASC
      LIMIT 300`,
    params,
  );
  return rows.map((r) => ({
    variantId: r.variant_id,
    productId: r.product_id,
    productTitle: r.product_title,
    productHandle: r.product_handle,
    status: r.status,
    variantTitle: r.variant_title,
    sku: r.sku,
    price: Number(r.price || 0),
    compareAtPrice: r.compare_at_price != null ? Number(r.compare_at_price) : null,
    inventoryQty: Number(r.inventory_qty || 0),
    trackInventory: Boolean(r.track_inventory),
    image: r.image,
  }));
}

export async function updateVariantStock(updates: { variantId: number; inventoryQty: number; price?: number; sku?: string }[], actor: string): Promise<void> {
  await tx(async (c) => {
    for (const u of updates) {
      if (u.price !== undefined) {
        await c.query("UPDATE variants SET inventory_qty = $1, price = $2, sku = COALESCE($3, sku) WHERE id = $4", [
          Math.max(0, Math.round(u.inventoryQty)),
          Math.max(0, u.price),
          u.sku ?? null,
          u.variantId,
        ]);
      } else {
        await c.query("UPDATE variants SET inventory_qty = $1 WHERE id = $2", [Math.max(0, Math.round(u.inventoryQty)), u.variantId]);
      }
    }
    await c.query("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'stock.bulk', 'variants', $2)", [
      actor,
      JSON.stringify({ count: updates.length }),
    ]);
  });
  purge({ kind: "product" });
}

export async function bulkUpdateProducts(
  rows: { id: number; title?: string; status?: string; vendor?: string; productType?: string }[],
  actor: string,
): Promise<void> {
  await tx(async (c) => {
    for (const r of rows) {
      await c.query(
        `UPDATE products
            SET title = COALESCE($1, title),
                status = COALESCE($2, status),
                vendor = COALESCE($3, vendor),
                product_type = COALESCE($4, product_type),
                updated_at = now()
          WHERE id = $5`,
        [r.title ?? null, r.status ?? null, r.vendor ?? null, r.productType ?? null, r.id],
      );
    }
    await c.query("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'products.bulk', 'products', $2)", [
      actor,
      JSON.stringify({ count: rows.length }),
    ]);
  });
  purge({ kind: "product" });
}

export async function createQuickProduct(
  input: {
    title: string;
    handle?: string;
    status?: "active" | "draft" | "archived";
    vendor?: string;
    productType?: string;
    bodyHtml?: string;
    price?: number;
    compareAtPrice?: number | null;
    sku?: string;
    inventoryQty?: number;
    collectionIds?: number[];
    fileIds?: number[];
  },
  actor: string,
): Promise<string> {
  const title = input.title.trim();
  if (!title) throw new Error("Product title is required.");
  const handle = await uniqueHandle("products", cleanHandle(input.handle || title, title));
  const status = input.status || "draft";

  const productId = await tx(async (c) => {
    const pRes = await c.query<{ id: string }>(
      `INSERT INTO products (handle, title, body_html, vendor, product_type, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [handle, title, input.bodyHtml || "", input.vendor || "", input.productType || "", status, status === "active" ? new Date() : null],
    );
    const pid = Number(pRes.rows[0].id);

    await c.query(
      `INSERT INTO variants (product_id, position, title, sku, price, compare_at_price, inventory_qty)
       VALUES ($1, 1, 'Default Title', $2, $3, $4, $5)`,
      [pid, input.sku || "", Number(input.price || 0), input.compareAtPrice ?? null, Number(input.inventoryQty ?? 10)],
    );

    if (input.fileIds?.length) {
      for (let idx = 0; idx < input.fileIds.length; idx++) {
        await c.query("INSERT INTO product_images (product_id, file_id, position) VALUES ($1, $2, $3)", [pid, input.fileIds[idx], idx + 1]);
      }
    }
    if (input.collectionIds?.length) {
      for (const cid of input.collectionIds) {
        await c.query("INSERT INTO collection_products (collection_id, product_id, position) VALUES ($1, $2, 0) ON CONFLICT DO NOTHING", [cid, pid]);
      }
    }
    await c.query("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'product.create', 'products', $2)", [actor, String(pid)]);
    return String(pid);
  });

  purge({ kind: "product", handle });
  return productId;
}

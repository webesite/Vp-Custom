import "server-only";
import { sql, tx } from "@/lib/db";
import { mediaUrl } from "@/lib/data/media";
import { PAGE, cleanHandle, gid, getMetafields, idOf, like, offsetOf, paged, uniqueHandle, type MetafieldValue, type PageInfo } from "./common";

export type ProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export { nodeLabels } from "./common";

export type ProductRow = {
  id: string;
  legacyId: string;
  title: string;
  handle: string;
  status: ProductStatus;
  productType: string;
  totalInventory: number | null;
  image: string | null;
  price: string;
  templateSuffix: string | null;
  updatedAt: string;
};

export type ProductDetail = ProductRow & {
  descriptionHtml: string;
  vendor: string;
  tags: string[];
  seo: { title: string | null; description: string | null };
  publishedAt: string | null;
  images: { id: string; fileId: string; url: string; alt: string }[];
  variants: { id: string; title: string; sku: string | null; price: string; compareAtPrice: string | null; inventoryQuantity: number | null; inventoryPolicy: string; trackInventory: boolean; availableForSale: boolean }[];
  metafields: MetafieldValue[];
  collections: { id: string; title: string; handle: string }[];
};

type Raw = {
  id: string; title: string; handle: string; status: string; product_type: string; template_suffix: string | null; updated_at: Date;
  inv: number | null; price: string | null; filename: string | null;
};

const ROW = `SELECT p.id, p.title, p.handle, p.status, p.product_type, p.template_suffix, p.updated_at,
    (SELECT sum(inventory_qty)::int FROM variants WHERE product_id = p.id AND track_inventory) AS inv,
    (SELECT min(price) FROM variants WHERE product_id = p.id) AS price,
    (SELECT f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1) AS filename
  FROM products p`;

const toRow = (p: Raw): ProductRow => ({
  id: gid("Product", p.id),
  legacyId: String(p.id),
  title: p.title,
  handle: p.handle,
  status: p.status.toUpperCase() as ProductStatus,
  productType: p.product_type,
  totalInventory: p.inv,
  image: p.filename ? mediaUrl(p.filename) : null,
  price: p.price ?? "0",
  templateSuffix: p.template_suffix,
  updatedAt: p.updated_at.toISOString(),
});

/** Search: free text (title / handle / sku), `status:draft`, `tag:x`, `type:x`. */
export async function listProducts(opts: { query?: string; after?: string | null; before?: string | null; first?: number } = {}): Promise<{ rows: ProductRow[]; pageInfo: PageInfo }> {
  const size = opts.first ?? PAGE;
  const offset = offsetOf(opts);
  const where: string[] = [];
  const params: unknown[] = [];
  let text = opts.query ?? "";
  text = text.replace(/\b(status|tag|type):(\S+)/gi, (_, k: string, v: string) => {
    params.push(k.toLowerCase() === "status" ? v.toLowerCase() : v);
    const n = `$${params.length}`;
    where.push(k.toLowerCase() === "status" ? `p.status = ${n}` : k.toLowerCase() === "tag" ? `${n} = ANY(p.tags)` : `p.product_type ILIKE ${n}`);
    return "";
  });
  if (text.trim()) {
    params.push(like(text.trim()));
    const n = `$${params.length}`;
    where.push(`(p.title ILIKE ${n} OR p.handle ILIKE ${n} OR EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.sku ILIKE ${n}))`);
  }
  params.push(offset, size + 1);
  const rows = await sql<Raw>(`${ROW} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY p.updated_at DESC, p.id DESC OFFSET $${params.length - 1} LIMIT $${params.length}`, params);
  return paged(rows.map(toRow), offset, size);
}

export async function getProduct(legacyId: string): Promise<ProductDetail | null> {
  const id = Number(legacyId);
  const p = (await sql<Raw & { body_html: string; vendor: string; tags: string[]; seo_title: string | null; seo_description: string | null; published_at: Date | null }>(
    `${ROW.replace("FROM products p", ", p.body_html, p.vendor, p.tags, p.seo_title, p.seo_description, p.published_at FROM products p")} WHERE p.id = $1`,
    [id],
  ))[0];
  if (!p) return null;
  const [images, variants, metafields, collections] = await Promise.all([
    sql<{ id: string; file_id: string; filename: string; alt: string }>(
      "SELECT pi.id, pi.file_id, f.filename, pi.alt FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = $1 ORDER BY pi.position, pi.id",
      [id],
    ),
    sql<{ id: string; title: string; sku: string; price: string; compare_at_price: string | null; inventory_qty: number; inventory_policy: string; track_inventory: boolean }>(
      "SELECT id, title, sku, price, compare_at_price, inventory_qty, inventory_policy, track_inventory FROM variants WHERE product_id = $1 ORDER BY position, id",
      [id],
    ),
    getMetafields("product", id),
    sql<{ id: string; title: string; handle: string }>(
      "SELECT c.id, c.title, c.handle FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = $1 ORDER BY c.title",
      [id],
    ),
  ]);
  return {
    ...toRow(p),
    descriptionHtml: p.body_html,
    vendor: p.vendor,
    tags: p.tags,
    seo: { title: p.seo_title, description: p.seo_description },
    publishedAt: p.published_at ? p.published_at.toISOString() : null,
    images: images.map((i) => ({ id: i.id, fileId: i.file_id, url: mediaUrl(i.filename), alt: i.alt })),
    variants: variants.map((v) => ({
      id: gid("ProductVariant", v.id), title: v.title, sku: v.sku || null, price: v.price, compareAtPrice: v.compare_at_price,
      inventoryQuantity: v.inventory_qty, inventoryPolicy: v.inventory_policy, trackInventory: v.track_inventory,
      availableForSale: !v.track_inventory || v.inventory_policy === "continue" || v.inventory_qty > 0,
    })),
    metafields,
    collections: collections.map((c) => ({ id: gid("Collection", c.id), title: c.title, handle: c.handle })),
  };
}

export type ProductUpdate = {
  id: string;
  title: string;
  handle: string;
  descriptionHtml: string;
  status: ProductStatus;
  productType: string;
  vendor: string;
  tags: string[];
  templateSuffix: string | null;
  seo: { title: string; description: string };
};

export async function updateProduct(input: ProductUpdate): Promise<{ handle: string }> {
  const id = idOf(input.id, "Product");
  if (!input.title) throw new Error("Title is required.");
  const handle = cleanHandle(input.handle, input.title);
  if ((await sql("SELECT 1 FROM products WHERE handle = $1 AND id <> $2", [handle, id])).length) throw new Error(`Handle "${handle}" is already used by another product.`);
  const status = input.status.toLowerCase();
  const rows = await sql<{ handle: string }>(
    `UPDATE products SET title = $2, handle = $3, body_html = $4, status = $5, product_type = $6, vendor = $7, tags = $8, template_suffix = $9,
            seo_title = $10, seo_description = $11, published_at = CASE WHEN $5 = 'active' THEN coalesce(published_at, now()) ELSE published_at END, updated_at = now()
      WHERE id = $1 RETURNING handle`,
    [id, input.title, handle, input.descriptionHtml, status, input.productType, input.vendor, input.tags, input.templateSuffix || null, input.seo.title || null, input.seo.description || null],
  );
  if (!rows[0]) throw new Error("Product not found.");
  return rows[0];
}

export type VariantUpdate = { id: string; price: string; compareAtPrice: string | null; sku?: string; inventoryQuantity?: number; inventoryPolicy?: string; trackInventory?: boolean };

export async function updateVariants(productId: string, variants: VariantUpdate[]): Promise<void> {
  if (!variants.length) return;
  const pid = idOf(productId, "Product");
  await tx(async (c) => {
    for (const v of variants) {
      const r = await c.query(
        `UPDATE variants SET price = $3, compare_at_price = $4, sku = coalesce($5, sku), inventory_qty = coalesce($6, inventory_qty),
                inventory_policy = coalesce($7, inventory_policy), track_inventory = coalesce($8, track_inventory)
          WHERE id = $1 AND product_id = $2`,
        [idOf(v.id, "ProductVariant"), pid, v.price, v.compareAtPrice, v.sku ?? null, v.inventoryQuantity ?? null, v.inventoryPolicy ?? null, v.trackInventory ?? null],
      );
      if (!r.rowCount) throw new Error("Variant not found.");
    }
    await c.query("UPDATE products SET updated_at = now() WHERE id = $1", [pid]);
  });
}

export async function createProduct(title: string): Promise<{ legacyId: string; handle: string }> {
  const handle = await uniqueHandle("products", cleanHandle("", title));
  return tx(async (c) => {
    const r = await c.query<{ id: string }>("INSERT INTO products (handle, title, status) VALUES ($1, $2, 'draft') RETURNING id", [handle, title]);
    const id = r.rows[0].id;
    await c.query("INSERT INTO product_options (product_id, position, name) VALUES ($1, 1, 'Title')", [id]);
    await c.query("INSERT INTO variants (product_id, position, title, option1) VALUES ($1, 1, 'Default Title', 'Default Title')", [id]);
    return { legacyId: String(id), handle };
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await sql("DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1", [idOf(id, "Product")]);
  await sql("DELETE FROM products WHERE id = $1", [idOf(id, "Product")]);
}

/** Attach an uploaded file to a product (appended). */
export async function addProductImage(productId: string, fileId: number, alt: string): Promise<void> {
  const pid = idOf(productId, "Product");
  await sql(
    "INSERT INTO product_images (product_id, file_id, position, alt) VALUES ($1, $2, coalesce((SELECT max(position) + 1 FROM product_images WHERE product_id = $1), 1), $3)",
    [pid, fileId, alt],
  );
  await sql("UPDATE products SET updated_at = now() WHERE id = $1", [pid]);
}

export async function updateProductImages(productId: string, images: { id: string; alt: string; position: number; remove: boolean }[]): Promise<void> {
  const pid = idOf(productId, "Product");
  await tx(async (c) => {
    for (const i of images) {
      if (i.remove) await c.query("DELETE FROM product_images WHERE id = $1 AND product_id = $2", [Number(i.id), pid]);
      else await c.query("UPDATE product_images SET alt = $3, position = $4 WHERE id = $1 AND product_id = $2", [Number(i.id), pid, i.alt, i.position]);
    }
    await c.query("UPDATE products SET updated_at = now() WHERE id = $1", [pid]);
  });
}

/** Lightweight product search for reference pickers (title / handle). */
export async function searchProductRefs(query: string, first = 20): Promise<{ id: string; title: string; handle: string }[]> {
  const rows = await sql<{ id: string; title: string; handle: string }>(
    `SELECT id, title, handle FROM products ${query ? "WHERE title ILIKE $2 OR handle ILIKE $2" : ""} ORDER BY title LIMIT $1`,
    query ? [first, like(query)] : [first],
  );
  return rows.map((r) => ({ id: gid("Product", r.id), title: r.title, handle: r.handle }));
}

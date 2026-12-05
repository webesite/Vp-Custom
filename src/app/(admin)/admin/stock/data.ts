import "server-only";
import { sql } from "@/lib/db";
import { like } from "@/lib/admin/common";

export type StockFilter2 = "" | "out" | "low";

export interface StockRow {
  variantId: string;
  productId: string;
  productNumericId: string;
  product: string;
  variant: string;
  status: string;
  image: string;
  price: number;
  compareAt: number | null;
  stock: number;
}

export async function isInventoryTracked(): Promise<boolean> {
  try {
    const rows = await sql<{ value: unknown }>("SELECT value FROM settings WHERE key = 'inventory_tracked'");
    if (!rows.length) return true;
    const v = rows[0].value;
    if (typeof v === "boolean") return v;
    if (v && typeof v === "object" && "tracked" in v) return Boolean((v as { tracked?: unknown }).tracked);
    if (typeof v === "string") return v !== "false";
    return true;
  } catch {
    return true;
  }
}

export async function vendorOptions(): Promise<{ name: string; count: number }[]> {
  return sql<{ name: string; count: number }>(
    `SELECT vendor AS name, count(*)::int AS count
       FROM products
      WHERE vendor <> ''
      GROUP BY vendor
      ORDER BY lower(vendor) ASC`,
  );
}

export async function listStock(opts: {
  q?: string;
  filter?: StockFilter2;
  status?: "" | "ACTIVE" | "DRAFT";
  collection?: string;
  vendor?: string;
  page?: number;
  perPage?: number;
}): Promise<{
  rows: StockRow[];
  total: number;
  liveCounts: { all: number; low: number; out: number };
}> {
  const perPage = Math.min(200, Math.max(1, opts.perPage ?? 50));
  const page = Math.max(1, opts.page ?? 1);
  const offset = (page - 1) * perPage;

  const where: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (opts.status === "ACTIVE" || opts.status === "DRAFT") {
    where.push(`p.status = $${i++}`);
    params.push(opts.status.toLowerCase());
  }
  if (opts.collection?.trim()) {
    where.push(
      `EXISTS (SELECT 1 FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = p.id AND c.handle = $${i++})`,
    );
    params.push(opts.collection.trim());
  }
  if (opts.vendor?.trim()) {
    where.push(`p.vendor = $${i++}`);
    params.push(opts.vendor.trim());
  }
  if (opts.filter === "out") {
    where.push(`EXISTS (SELECT 1 FROM variants v2 WHERE v2.product_id = p.id AND v2.inventory_qty <= 0)`);
  } else if (opts.filter === "low") {
    where.push(`EXISTS (SELECT 1 FROM variants v2 WHERE v2.product_id = p.id AND v2.inventory_qty BETWEEN 1 AND 5)`);
  }
  if (opts.q?.trim()) {
    where.push(
      `(p.title ILIKE $${i} OR p.vendor ILIKE $${i} OR p.handle ILIKE $${i} OR EXISTS (SELECT 1 FROM variants v2 WHERE v2.product_id = p.id AND (v2.title ILIKE $${i} OR v2.sku ILIKE $${i})))`,
    );
    params.push(like(opts.q.trim()));
    i++;
  }

  const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [countRes, prodRows, liveRes] = await Promise.all([
    sql<{ n: number }>(`SELECT count(*)::int AS n FROM products p ${wSql}`, params),
    sql<{ id: string }>(
      `SELECT p.id::text FROM products p ${wSql} ORDER BY lower(p.title) ASC, p.id ASC LIMIT $${i} OFFSET $${i + 1}`,
      [...params, perPage, offset],
    ),
    sql<{ all_cnt: number; low_cnt: number; out_cnt: number }>(
      `SELECT count(*)::int AS all_cnt,
              count(*) FILTER (WHERE v.inventory_qty BETWEEN 1 AND 5)::int AS low_cnt,
              count(*) FILTER (WHERE v.inventory_qty <= 0)::int AS out_cnt
         FROM variants v
         JOIN products p ON p.id = v.product_id
        WHERE p.status = 'active'`,
    ),
  ]);

  const total = countRes[0]?.n ?? 0;
  const lc = liveRes[0] ?? { all_cnt: 0, low_cnt: 0, out_cnt: 0 };
  const liveCounts = { all: lc.all_cnt, low: lc.low_cnt, out: lc.out_cnt };

  const productIds = prodRows.map((r) => Number(r.id)).filter(Boolean);
  if (!productIds.length) {
    return { rows: [], total, liveCounts };
  }

  const varRows = await sql<{
    variant_id: string;
    product_id: string;
    product_title: string;
    variant_title: string;
    status: string;
    price: string;
    compare_at_price: string | null;
    inventory_qty: number;
    image: string;
  }>(
    `SELECT v.id::text AS variant_id,
            p.id::text AS product_id,
            p.title AS product_title,
            v.title AS variant_title,
            upper(p.status) AS status,
            v.price::text AS price,
            v.compare_at_price::text AS compare_at_price,
            v.inventory_qty,
            COALESCE(
              (SELECT '/media/' || f.filename
                 FROM product_images pi
                 JOIN files f ON f.id = pi.file_id
                WHERE pi.id = v.image_id),
              (SELECT '/media/' || f.filename
                 FROM product_images pi
                 JOIN files f ON f.id = pi.file_id
                WHERE pi.product_id = p.id
                ORDER BY pi.position ASC
                LIMIT 1),
              ''
            ) AS image
       FROM variants v
       JOIN products p ON p.id = v.product_id
      WHERE p.id = ANY($1::bigint[])
      ORDER BY lower(p.title) ASC, p.id ASC, v.position ASC, v.id ASC`,
    [productIds],
  );

  const rows: StockRow[] = varRows.map((r) => ({
    variantId: r.variant_id,
    productId: r.product_id,
    productNumericId: r.product_id,
    product: r.product_title,
    variant: r.variant_title === "Default Title" ? "" : r.variant_title,
    status: r.status,
    image: r.image,
    price: Number(r.price || 0),
    compareAt: r.compare_at_price != null && Number(r.compare_at_price) > 0 ? Number(r.compare_at_price) : null,
    stock: Number(r.inventory_qty || 0),
  }));

  return { rows, total, liveCounts };
}

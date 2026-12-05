import "server-only";
import { sql } from "@/lib/db";
import { like } from "@/lib/admin/common";

export const LARGE_KB = 200;
export const HUGE_KB = 500;
export const SMALL_KB = 30;

export type MediaSize = "" | "large" | "huge" | "small";
export type MediaSort = "new" | "old" | "big" | "small";

export interface MediaRow {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  bytes: number | null;
  createdAt: string;
  product: { title: string; numericId: string } | null;
}

export async function listMedia(opts: {
  q?: string;
  missingAlt?: boolean;
  size?: MediaSize;
  productId?: string;
  sort?: MediaSort;
  page?: number;
  perPage?: number;
}): Promise<{ rows: MediaRow[]; total: number }> {
  const perPage = Math.min(200, Math.max(1, opts.perPage ?? 96));
  const page = Math.max(1, opts.page ?? 1);
  const offset = (page - 1) * perPage;

  const where: string[] = ["(f.mime_type = '' OR f.mime_type LIKE 'image%')"];
  const params: unknown[] = [];
  let i = 1;

  if (opts.q?.trim()) {
    where.push(`(f.filename ILIKE $${i} OR f.alt ILIKE $${i})`);
    params.push(like(opts.q.trim()));
    i++;
  }
  if (opts.missingAlt) {
    where.push("(f.alt IS NULL OR btrim(f.alt) = '')");
  }
  if (opts.size === "large") {
    where.push(`f.bytes > ${LARGE_KB * 1024}`);
  } else if (opts.size === "huge") {
    where.push(`f.bytes > ${HUGE_KB * 1024}`);
  } else if (opts.size === "small") {
    where.push(`f.bytes > 0 AND f.bytes < ${SMALL_KB * 1024}`);
  }
  if (opts.productId && /^\d+$/.test(opts.productId)) {
    where.push(`EXISTS (SELECT 1 FROM product_images pi WHERE pi.file_id = f.id AND pi.product_id = $${i++})`);
    params.push(Number(opts.productId));
  }

  const wSql = `WHERE ${where.join(" AND ")}`;
  const orderSql =
    opts.sort === "old"
      ? "f.created_at ASC, f.id ASC"
      : opts.sort === "big"
        ? "f.bytes DESC, f.id DESC"
        : opts.sort === "small"
          ? "f.bytes ASC, f.id ASC"
          : "f.created_at DESC, f.id DESC";

  const [countRows, rows] = await Promise.all([
    sql<{ n: number }>(`SELECT count(*)::int AS n FROM files f ${wSql}`, params),
    sql<{
      id: string;
      filename: string;
      alt: string;
      width: number | null;
      height: number | null;
      bytes: string;
      created_at: Date;
      product_id: string | null;
      product_title: string | null;
    }>(
      `SELECT f.id::text, f.filename, f.alt, f.width, f.height, f.bytes::text, f.created_at,
              p.id::text AS product_id, p.title AS product_title
         FROM files f
         LEFT JOIN LATERAL (
           SELECT pr.id, pr.title
             FROM product_images pi
             JOIN products pr ON pr.id = pi.product_id
            WHERE pi.file_id = f.id
            ORDER BY pi.position ASC
            LIMIT 1
         ) p ON true
         ${wSql}
        ORDER BY ${orderSql}
        LIMIT $${i} OFFSET $${i + 1}`,
      [...params, perPage, offset],
    ),
  ]);

  return {
    total: countRows[0]?.n ?? 0,
    rows: rows.map((r) => ({
      id: r.id,
      url: `/media/${r.filename}`,
      alt: r.alt || "",
      width: r.width,
      height: r.height,
      bytes: r.bytes != null ? Number(r.bytes) : null,
      createdAt: r.created_at.toISOString(),
      product: r.product_id && r.product_title ? { numericId: r.product_id, title: r.product_title } : null,
    })),
  };
}

export async function mediaCounts(): Promise<{
  all: number;
  large: number;
  huge: number;
  small: number;
  noAlt: number;
  totalBytes: number;
}> {
  const rows = await sql<{
    all_cnt: number;
    large_cnt: number;
    huge_cnt: number;
    small_cnt: number;
    no_alt_cnt: number;
    total_bytes: string;
  }>(
    `SELECT count(*)::int AS all_cnt,
            count(*) FILTER (WHERE bytes > ${LARGE_KB * 1024})::int AS large_cnt,
            count(*) FILTER (WHERE bytes > ${HUGE_KB * 1024})::int AS huge_cnt,
            count(*) FILTER (WHERE bytes > 0 AND bytes < ${SMALL_KB * 1024})::int AS small_cnt,
            count(*) FILTER (WHERE alt IS NULL OR btrim(alt) = '')::int AS no_alt_cnt,
            COALESCE(sum(bytes), 0)::text AS total_bytes
       FROM files
      WHERE mime_type = '' OR mime_type LIKE 'image%'`,
  );
  const r = rows[0];
  return {
    all: r?.all_cnt ?? 0,
    large: r?.large_cnt ?? 0,
    huge: r?.huge_cnt ?? 0,
    small: r?.small_cnt ?? 0,
    noAlt: r?.no_alt_cnt ?? 0,
    totalBytes: Number(r?.total_bytes || 0),
  };
}

export async function productsWithPhotos(): Promise<{ id: string; title: string; status: string }[]> {
  return sql<{ id: string; title: string; status: string }>(
    `SELECT DISTINCT p.id::text AS id, p.title, upper(p.status) AS status
       FROM products p
       JOIN product_images pi ON pi.product_id = p.id
      ORDER BY p.title ASC`,
  );
}

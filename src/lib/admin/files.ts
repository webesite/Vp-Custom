import "server-only";
import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/data/media";
import { uploadBufferToCloudinary } from "@/lib/cloudinary";
import { gid, like, offsetOf, paged, type PageInfo } from "./common";

const MEDIA_DIR = process.env.MEDIA_DIR || path.join(process.cwd(), "media");
const MAX_BYTES = 20 * 1024 * 1024;
/** Raster images and video only (SVG can carry scripts). */
const ALLOWED: Record<string, string[]> = {
  png: ["image/png"], jpeg: ["image/jpeg"], webp: ["image/webp"], gif: ["image/gif"], avif: ["image/avif", "image/heif"],
};
const EXT: Record<string, string> = { png: ".png", jpeg: ".jpg", webp: ".webp", gif: ".gif", avif: ".avif", heif: ".avif" };

export type FileRow = { id: string; gid: string; filename: string; url: string; alt: string; width: number | null; height: number | null; bytes: number; mime: string; createdAt: string; usedBy: number };

const safeBase = (name: string) =>
  name.normalize("NFKD").replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "file";

async function freeName(base: string, ext: string): Promise<string> {
  for (let i = 0; i < 1000; i++) {
    const n = `${base}${i ? `_${i}` : ""}${ext}`;
    const inDb = (await sql("SELECT 1 FROM files WHERE filename = $1", [n])).length > 0;
    const onDisk = await fs.stat(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ MEDIA_DIR, n)).then(() => true, () => false);
    if (!inDb && !onDisk) return n;
  }
  throw new Error("Could not name the file.");
}

/** Stores an uploaded image in MEDIA_DIR and records it; returns the file id. */
export async function saveUpload(file: File, alt = ""): Promise<number> {
  if (!file || typeof file.arrayBuffer !== "function" || !file.size) throw new Error("Choose a file to upload.");
  if (file.size > MAX_BYTES) throw new Error("Files must be 20 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new Error("Only PNG, JPG, WebP, GIF or AVIF images can be uploaded.");
  }
  const fmt = meta.format ?? "";
  if (!ALLOWED[fmt]) throw new Error("Only PNG, JPG, WebP, GIF or AVIF images can be uploaded.");
  const filename = await freeName(safeBase(file.name), EXT[fmt]);
  const cloudUrl = await uploadBufferToCloudinary(buf, filename, ALLOWED[fmt][0]);
  try {
    await fs.mkdir(MEDIA_DIR, { recursive: true });
    await fs.writeFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ MEDIA_DIR, filename), buf, { flag: "wx" });
  } catch (e) {
    if (!cloudUrl) throw e;
  }
  const r = await sql<{ id: string }>(
    "INSERT INTO files (filename, alt, mime_type, width, height, bytes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
    [filename, alt.slice(0, 500), ALLOWED[fmt][0], meta.width ?? null, meta.height ?? null, buf.length],
  );
  return Number(r[0].id);
}

export const formFile = (fd: FormData, key: string): File | null => {
  const v = fd.get(key);
  return v && typeof v === "object" && "arrayBuffer" in v && (v as File).size > 0 ? (v as File) : null;
};

const USED = `(SELECT count(*) FROM product_images WHERE file_id = f.id) + (SELECT count(*) FROM collections WHERE image_file_id = f.id)
  + (SELECT count(*) FROM articles WHERE image_file_id = f.id)
  + (SELECT count(*) FROM metaobjects WHERE fields::text LIKE '%"gid://vappods/MediaImage/' || f.id || '"%')
  + (SELECT count(*) FROM metafields WHERE value LIKE '%gid://vappods/MediaImage/' || f.id || '"%' OR value = 'gid://vappods/MediaImage/' || f.id)
  + (SELECT count(*) FROM theme_files WHERE strpos(content, 'shop_images' || chr(92) || '/' || f.filename) > 0 OR strpos(content, 'shop_images/' || f.filename) > 0)`;

type Raw = { id: string; filename: string; alt: string; width: number | null; height: number | null; bytes: string; mime_type: string; created_at: Date; used: number };
const toRow = (f: Raw): FileRow => ({
  id: String(f.id), gid: gid("MediaImage", f.id), filename: f.filename, url: mediaUrl(f.filename), alt: f.alt, width: f.width, height: f.height,
  bytes: Number(f.bytes), mime: f.mime_type, createdAt: f.created_at.toISOString(), usedBy: Number(f.used),
});

export async function listFiles(opts: { query?: string; after?: string | null; before?: string | null; first?: number } = {}): Promise<{ rows: FileRow[]; pageInfo: PageInfo }> {
  const size = opts.first ?? 60;
  const offset = offsetOf(opts);
  const rows = opts.query
    ? await sql<Raw>(`SELECT f.*, ${USED} AS used FROM files f WHERE f.filename ILIKE $1 OR f.alt ILIKE $1 ORDER BY f.created_at DESC, f.id DESC OFFSET $2 LIMIT $3`, [like(opts.query), offset, size + 1])
    : await sql<Raw>(`SELECT f.*, ${USED} AS used FROM files f ORDER BY f.created_at DESC, f.id DESC OFFSET $1 LIMIT $2`, [offset, size + 1]);
  return paged(rows.map(toRow), offset, size);
}

export async function updateFileAlt(id: string, alt: string): Promise<void> {
  await sql("UPDATE files SET alt = $2 WHERE id = $1", [Number(id), alt.slice(0, 500)]);
}

/** Deletes a file that nothing references. */
export async function deleteFile(id: string): Promise<void> {
  const f = (await sql<Raw>(`SELECT f.*, ${USED} AS used FROM files f WHERE f.id = $1`, [Number(id)]))[0];
  if (!f) throw new Error("File not found.");
  if (Number(f.used) > 0) throw new Error(`"${f.filename}" is still used (${f.used}×). Remove it from products / entries / theme first.`);
  await sql("DELETE FROM files WHERE id = $1", [Number(id)]);
  await fs.unlink(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ MEDIA_DIR, f.filename)).catch(() => {});
}

export async function searchFileRefs(query: string): Promise<{ id: string; label: string; sub: string }[]> {
  const rows = query
    ? await sql<{ id: string; filename: string; alt: string }>("SELECT id, filename, alt FROM files WHERE filename ILIKE $1 OR alt ILIKE $1 ORDER BY created_at DESC LIMIT 30", [like(query)])
    : await sql<{ id: string; filename: string; alt: string }>("SELECT id, filename, alt FROM files ORDER BY created_at DESC LIMIT 30");
  return rows.map((r) => ({ id: gid("MediaImage", r.id), label: r.filename, sub: r.alt }));
}

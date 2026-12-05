import "server-only";
import { sql } from "@/lib/db";
import type { MfImage } from "./metafields";

/** Public URL of an uploaded file (served by app/media/[name]/route.ts; `?width=` resizes). */
export const mediaUrl = (filename: string) => `/media/${encodeURIComponent(filename)}?v=1`;

export type FileRow = { id: string; filename: string; alt: string; width: number | null; height: number | null; mime_type: string };

export const fileToImage = (f: Pick<FileRow, "filename" | "alt" | "width" | "height">, alt?: string): MfImage => ({
  url: mediaUrl(f.filename),
  alt: alt ?? f.alt ?? "",
  width: f.width ?? 0,
  height: f.height ?? 0,
});

export async function loadFiles(ids: number[]): Promise<Map<number, MfImage>> {
  const out = new Map<number, MfImage>();
  if (!ids.length) return out;
  const rows = await sql<FileRow>("SELECT id, filename, alt, width, height, mime_type FROM files WHERE id = ANY($1::bigint[])", [ids]);
  for (const r of rows) out.set(Number(r.id), fileToImage(r));
  return out;
}

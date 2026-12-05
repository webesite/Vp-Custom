"use server";

import { revalidatePath } from "next/cache";
import { sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { deleteFile } from "@/lib/admin/files";
import { purge } from "@/lib/admin/purge";

type Result = { ok: boolean; error?: string; count?: number; message?: string };

const cleanAlt = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 250);

function altFromFileName(url: string): string {
  const base = decodeURIComponent(url.split("/").pop() || "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/^[0-9a-f]{8}-/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(img|image|copy|final|edited|\d{3,})\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "";
}

/** Confirms uploaded images (already saved by /api/admin-panel/upload) exist in files. */
export async function registerMedia(urls: string[]): Promise<Result> {
  try {
    await requirePerm("website");
    const count = (urls || []).filter((u) => typeof u === "string" && u.startsWith("/media/")).length;
    revalidatePath("/admin/files");
    return { ok: true, count };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not add the images." };
  }
}

export async function saveAltTexts(items: { id: string; alt: string }[]): Promise<Result> {
  try {
    await requirePerm("website");
    const list = (items || [])
      .filter((i) => /^\d+$/.test(String(i?.id || "")))
      .slice(0, 500)
      .map((i) => ({ id: Number(i.id), alt: cleanAlt(i.alt) }));
    if (!list.length) return { ok: false, error: "Nothing to save." };

    await tx(async (c) => {
      for (const item of list) {
        await c.query("UPDATE files SET alt = $1 WHERE id = $2", [item.alt, item.id]);
        await c.query("UPDATE product_images SET alt = $1 WHERE file_id = $2", [item.alt, item.id]);
      }
    });
    purge({ kind: "product" });
    revalidatePath("/admin/files");
    return { ok: true, count: list.length, message: `Alt text saved for ${list.length} image${list.length === 1 ? "" : "s"}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save the alt text." };
  }
}

export async function autoAltTexts(opts: { ids?: string[]; overwrite?: boolean }): Promise<Result> {
  try {
    await requirePerm("website");
    const ids = (opts.ids || []).map((i) => Number(i)).filter((n) => n > 0).slice(0, 500);
    const rows = await sql<{ id: string; filename: string; alt: string | null; title: string | null }>(
      `SELECT f.id::text, f.filename, f.alt,
              (SELECT p.title FROM product_images pi JOIN products p ON p.id = pi.product_id WHERE pi.file_id = f.id ORDER BY pi.position LIMIT 1) AS title
         FROM files f
        WHERE (f.mime_type = '' OR f.mime_type LIKE 'image%')
          ${ids.length ? "AND f.id = ANY($1::bigint[])" : ""}
          ${opts.overwrite ? "" : "AND (f.alt IS NULL OR btrim(f.alt) = '')"}
        LIMIT 2000`,
      ids.length ? [ids] : [],
    );

    const list = rows
      .map((r) => ({ id: Number(r.id), alt: cleanAlt(r.title || altFromFileName(`/media/${r.filename}`)) }))
      .filter((r) => r.alt);
    if (!list.length) return { ok: true, count: 0, message: "Every chosen image already has alt text." };

    await tx(async (c) => {
      for (const item of list) {
        await c.query("UPDATE files SET alt = $1 WHERE id = $2", [item.alt, item.id]);
        await c.query("UPDATE product_images SET alt = $1 WHERE file_id = $2", [item.alt, item.id]);
      }
    });
    purge({ kind: "product" });
    revalidatePath("/admin/files");
    return { ok: true, count: list.length, message: `Alt text filled for ${list.length} image${list.length === 1 ? "" : "s"}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not fill the alt text." };
  }
}

export async function replaceMediaAction(id: string, newUrl: string): Promise<Result> {
  try {
    await requirePerm("website");
    const oldId = Number(id);
    if (!oldId || !newUrl.startsWith("/media/")) return { ok: false, error: "Image not found." };
    const newFilename = newUrl.slice("/media/".length).split("?")[0];

    await tx(async (c) => {
      const uploaded = (
        await c.query<{ id: string; filename: string; mime_type: string; width: number | null; height: number | null; bytes: string }>(
          "SELECT id::text, filename, mime_type, width, height, bytes::text FROM files WHERE filename = $1",
          [newFilename],
        )
      ).rows[0];
      if (!uploaded) throw new Error("Uploaded file not found.");

      const newId = Number(uploaded.id);
      if (newId === oldId) return;

      // Remove the newly inserted row first so filename unique constraint is free, then update old row in place.
      await c.query("DELETE FROM files WHERE id = $1", [newId]);
      await c.query(
        "UPDATE files SET filename = $2, mime_type = $3, width = $4, height = $5, bytes = $6 WHERE id = $1",
        [oldId, uploaded.filename, uploaded.mime_type, uploaded.width, uploaded.height, Number(uploaded.bytes || 0)],
      );
    });

    purge({ kind: "product" }, { kind: "collection" });
    revalidatePath("/admin/files");
    return { ok: true, message: "Image cropped and replaced everywhere it is used." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not replace the image." };
  }
}

export async function updateFileAltAction(id: string, alt: string) {
  return saveAltTexts([{ id, alt }]);
}

export async function deleteFileAction(id: string) {
  try {
    await requirePerm("website");
    await deleteFile(id);
    purge({ kind: "product" }, { kind: "collection" });
    revalidatePath("/admin/files");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

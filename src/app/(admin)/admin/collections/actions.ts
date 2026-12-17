"use server";

import { revalidatePath } from "next/cache";
import { sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { createCollection, deleteCollection } from "@/lib/admin/collections";
import { audit } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";

function toNumericIds(ids: string[]): number[] {
  return [...new Set(ids.map((id) => Number(String(id).split("/").pop())).filter((n) => Number.isFinite(n) && n > 0))];
}

export async function createCollectionAction(title: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requirePerm("catalog");
    const clean = title.trim();
    if (!clean) return { ok: false, error: "Title is required." };
    const c = await createCollection(clean);
    await audit("collection.create", "collection", c.legacyId, { handle: c.handle });
    purge({ kind: "collection", handle: c.handle });
    revalidatePath("/admin/collections");
    return { ok: true, id: c.legacyId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not create." };
  }
}

export async function deleteCollectionAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requirePerm("catalog");
    await deleteCollection(id);
    await audit("collection.delete", "collection", id);
    purge({ kind: "collection" }, { kind: "product" });
    revalidatePath("/admin/collections");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete." };
  }
}

export async function bulkSetCollectionPublishedAction(
  ids: string[],
  published: boolean,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    await requirePerm("catalog");
    const numIds = toNumericIds(ids);
    if (!numIds.length) return { ok: false, error: "Pick at least one category." };

    const updated = await sql<{ id: string; handle: string }>(
      "UPDATE collections SET published = $1, updated_at = now() WHERE id = ANY($2::bigint[]) RETURNING id::text, handle",
      [published, numIds],
    );

    await audit("collection.bulk_status", "collection", String(updated.length), { published, ids: numIds });
    purge({ kind: "collection" }, { kind: "product" });
    revalidatePath("/admin/collections");
    return {
      ok: true,
      message: `${updated.length} ${updated.length === 1 ? "category" : "categories"} ${published ? "published" : "set to draft"}.`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not update status." };
  }
}

export async function bulkDeleteCollectionsAction(
  ids: string[],
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    await requirePerm("catalog");
    const numIds = toNumericIds(ids);
    if (!numIds.length) return { ok: false, error: "Pick at least one category." };

    const deleted = await tx(async (c) => {
      await c.query("DELETE FROM metafields WHERE owner_type = 'collection' AND owner_id = ANY($1::bigint[])", [numIds]);
      const res = await c.query<{ id: string }>(
        "DELETE FROM collections WHERE id = ANY($1::bigint[]) RETURNING id::text",
        [numIds],
      );
      return res.rows;
    });

    await audit("collection.bulk_delete", "collection", String(deleted.length), { ids: numIds });
    purge({ kind: "collection" }, { kind: "product" });
    revalidatePath("/admin/collections");
    return {
      ok: true,
      message: `${deleted.length} ${deleted.length === 1 ? "category" : "categories"} deleted.`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete categories." };
  }
}

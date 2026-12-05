"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { createCollection, deleteCollection } from "@/lib/admin/collections";
import { audit } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";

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

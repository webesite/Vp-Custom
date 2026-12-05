"use server";
import { runAdminAction, safeBack, fstr, fbool } from "@/lib/admin/action";
import {
  updateCollection, addProductsToCollection, removeProductsFromCollection, createCollection, deleteCollection, setCollectionImage, reorderCollection, SORT_ORDERS,
} from "@/lib/admin/collections";
import { applyMetafieldChanges, audit, idOf } from "@/lib/admin/common";
import { changedFields } from "@/lib/admin/formFields";
import { formFile, saveUpload } from "@/lib/admin/files";
import { purge } from "@/lib/admin/purge";

export async function saveCollectionAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/collections"), async () => {
    const id = fstr(fd, "id");
    const sortOrder = fstr(fd, "sortOrder");
    if (!(SORT_ORDERS as readonly string[]).includes(sortOrder)) throw new Error("Invalid sort order");
    const oldHandle = fstr(fd, "oldHandle");
    const { handle } = await updateCollection({
      id,
      title: fstr(fd, "title").trim(),
      handle: fstr(fd, "handle").trim(),
      descriptionHtml: fstr(fd, "descriptionHtml"),
      templateSuffix: fstr(fd, "templateSuffix").trim() || null,
      sortOrder,
      published: fbool(fd, "published"),
      seo: { title: fstr(fd, "seoTitle").trim(), description: fstr(fd, "seoDescription").trim() },
    });
    const file = formFile(fd, "image");
    if (file) await setCollectionImage(id, await saveUpload(file, fstr(fd, "imageAlt").trim()), fstr(fd, "imageAlt").trim());
    else if (fbool(fd, "removeImage")) await setCollectionImage(id, null, "");
    else await setCollectionImage(id, fstr(fd, "imageFileId") ? Number(fstr(fd, "imageFileId")) : null, fstr(fd, "imageAlt").trim());

    const n = await applyMetafieldChanges("collection", idOf(id, "Collection"), changedFields(fd));
    await audit("collection.update", "collection", idOf(id, "Collection"), { handle });
    purge({ kind: "collection", handle }, { kind: "product" }, ...(oldHandle && oldHandle !== handle ? [{ kind: "collection" as const, handle: oldHandle }] : []));
    return `Saved${n ? ` · ${n} metafield(s)` : ""}.`;
  });
}

export async function createCollectionAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/collections", async () => {
    const title = fstr(fd, "title").trim();
    if (!title) throw new Error("Title is required.");
    const c = await createCollection(title);
    await audit("collection.create", "collection", c.legacyId, { handle: c.handle });
    return { message: "Collection created (hidden until you publish it).", to: `/admin/collections/${c.legacyId}` };
  });
}

export async function deleteCollectionAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/collections"), async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deleteCollection(fstr(fd, "id"));
    await audit("collection.delete", "collection", fstr(fd, "id"), { handle: fstr(fd, "handle") });
    purge({ kind: "collection", handle: fstr(fd, "handle") }, { kind: "product" });
    return { message: "Collection deleted.", to: "/admin/collections" };
  });
}

export async function addCollectionProductsAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/collections"), async () => {
    const ids = fd.getAll("f|add").map(String).filter(Boolean);
    if (!ids.length) throw new Error("Pick at least one product.");
    await addProductsToCollection(fstr(fd, "id"), ids);
    purge({ kind: "collection", handle: fstr(fd, "handle") }, { kind: "product" });
    return `${ids.length} product(s) added.`;
  });
}

export async function removeCollectionProductAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/collections"), async () => {
    await removeProductsFromCollection(fstr(fd, "id"), [fstr(fd, "productId")]);
    purge({ kind: "collection", handle: fstr(fd, "handle") }, { kind: "product" });
    return "Product removed from collection.";
  });
}

/** Moves one product up / down in a manually sorted collection. */
export async function moveCollectionProductAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/collections"), async () => {
    const order = fd.getAll("order").map(String);
    const i = order.indexOf(fstr(fd, "productId"));
    const j = i + (fstr(fd, "dir") === "up" ? -1 : 1);
    if (i < 0 || j < 0 || j >= order.length) return "Nothing to move.";
    [order[i], order[j]] = [order[j], order[i]];
    await reorderCollection(fstr(fd, "id"), order);
    purge({ kind: "collection", handle: fstr(fd, "handle") });
    return "Order updated.";
  });
}

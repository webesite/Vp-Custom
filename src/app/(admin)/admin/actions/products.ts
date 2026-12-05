"use server";
import { runAdminAction, safeBack, fstr, fbool, tagsFrom } from "@/lib/admin/action";
import { updateProduct, updateVariants, createProduct, deleteProduct, addProductImage, updateProductImages, type ProductStatus, type VariantUpdate } from "@/lib/admin/products";
import { applyMetafieldChanges, audit, idOf } from "@/lib/admin/common";
import { changedFields } from "@/lib/admin/formFields";
import { formFile, saveUpload } from "@/lib/admin/files";
import { purge } from "@/lib/admin/purge";

const STATUSES: ProductStatus[] = ["ACTIVE", "DRAFT", "ARCHIVED"];
const money = (v: string, what: string) => {
  if (!v || !Number.isFinite(Number(v)) || Number(v) < 0) throw new Error(`Invalid ${what} "${v}"`);
  return Number(v).toFixed(2);
};

export async function saveProductAction(fd: FormData): Promise<void> {
  const back = safeBack(fd.get("back"), "/admin/products");
  await runAdminAction(back, async () => {
    const id = fstr(fd, "id");
    const oldHandle = fstr(fd, "oldHandle");
    const status = fstr(fd, "status") as ProductStatus;
    if (!STATUSES.includes(status)) throw new Error("Invalid status");
    const { handle } = await updateProduct({
      id,
      title: fstr(fd, "title").trim(),
      handle: fstr(fd, "handle").trim(),
      descriptionHtml: fstr(fd, "descriptionHtml"),
      status,
      productType: fstr(fd, "productType").trim(),
      vendor: fstr(fd, "vendor").trim(),
      tags: tagsFrom(fstr(fd, "tags")),
      templateSuffix: fstr(fd, "templateSuffix").trim() || null,
      seo: { title: fstr(fd, "seoTitle").trim(), description: fstr(fd, "seoDescription").trim() },
    });

    // Variants: every row is submitted (price, compare-at, SKU, stock, policy, tracking)
    const variants: VariantUpdate[] = fd
      .getAll("variantId")
      .map(String)
      .map((vid) => {
        const cmp = fstr(fd, `vc|${vid}`).trim();
        const qty = fstr(fd, `vq|${vid}`).trim();
        if (qty && !/^-?\d+$/.test(qty)) throw new Error(`Invalid stock "${qty}"`);
        return {
          id: vid,
          price: money(fstr(fd, `vp|${vid}`).trim(), "price"),
          compareAtPrice: cmp ? money(cmp, "compare-at price") : null,
          sku: fstr(fd, `vs|${vid}`).trim(),
          inventoryQuantity: qty ? Number(qty) : undefined,
          inventoryPolicy: fbool(fd, `vcont|${vid}`) ? "continue" : "deny",
          trackInventory: fbool(fd, `vtrack|${vid}`),
        };
      });
    await updateVariants(id, variants);

    // Media: alt text, order, removal
    const images = fd.getAll("imageId").map(String).map((iid, i) => ({
      id: iid, alt: fstr(fd, `ia|${iid}`).trim(), position: Number(fstr(fd, `ip|${iid}`)) || i + 1, remove: fbool(fd, `ir|${iid}`),
    }));
    if (images.length) await updateProductImages(id, images);

    const n = await applyMetafieldChanges("product", idOf(id, "Product"), changedFields(fd));
    await audit("product.update", "product", idOf(id, "Product"), { handle });
    purge({ kind: "product", handle }, ...(oldHandle && oldHandle !== handle ? [{ kind: "product" as const, handle: oldHandle }] : []));
    return `Saved${n ? ` · ${n} metafield(s)` : ""}.`;
  });
}

export async function uploadProductImageAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/products"), async () => {
    const file = formFile(fd, "file");
    if (!file) throw new Error("Choose an image.");
    const id = fstr(fd, "id");
    const fileId = await saveUpload(file, fstr(fd, "alt").trim());
    await addProductImage(id, fileId, fstr(fd, "alt").trim());
    purge({ kind: "product", handle: fstr(fd, "handle") });
    return "Image added.";
  });
}

export async function createProductAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/products", async () => {
    const title = fstr(fd, "title").trim();
    if (!title) throw new Error("Title is required.");
    const p = await createProduct(title);
    await audit("product.create", "product", p.legacyId, { handle: p.handle });
    purge({ kind: "product", handle: p.handle });
    return { message: "Draft product created.", to: `/admin/products/${p.legacyId}` };
  });
}

export async function deleteProductAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/products"), async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deleteProduct(fstr(fd, "id"));
    await audit("product.delete", "product", fstr(fd, "id"), { handle: fstr(fd, "handle") });
    purge({ kind: "product", handle: fstr(fd, "handle") });
    return { message: "Product deleted.", to: "/admin/products" };
  });
}

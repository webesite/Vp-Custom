"use server";

import { revalidatePath } from "next/cache";
import { gid, parseGid, sql } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { audit } from "@/lib/admin/common";
import { createMetaobject, deleteMetaobject, updateMetaobject } from "@/lib/admin/metaobjects";
import { purge } from "@/lib/admin/purge";
import { ensureContentDefinition, type ContentMetaobjectType } from "./lib";

export type ActionResult = { ok: boolean; message?: string; error?: string };

async function resolveImageField(imageUrl: string, imageFileId?: string): Promise<string> {
  if (imageFileId && parseGid(imageFileId, "MediaImage") !== null) return imageFileId;
  const trimmed = imageUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/media/")) {
    const filename = trimmed.slice("/media/".length).split("?")[0];
    const row = (await sql<{ id: string }>("SELECT id::text FROM files WHERE filename = $1 LIMIT 1", [filename]))[0];
    if (row) return gid("MediaImage", row.id);
  }
  return trimmed;
}

function str(v: unknown): string {
  return v == null ? "" : String(v);
}

async function buildFields(
  kind: ContentMetaobjectType,
  payload: Record<string, unknown>,
): Promise<{ key: string; value: string | null }[]> {
  switch (kind) {
    case "hero_slide": {
      const imageVal = await resolveImageField(str(payload.imageUrl ?? payload.image), str(payload.imageFileId) || undefined);
      return [
        { key: "title", value: str(payload.title).trim() },
        { key: "description", value: str(payload.description).trim() },
        { key: "badge", value: str(payload.badge).trim() },
        { key: "button_text", value: str(payload.buttonText).trim() },
        { key: "button_link", value: str(payload.buttonLink).trim() },
        { key: "position", value: String(Number(payload.position) || 0) },
        { key: "image", value: imageVal || null },
      ];
    }
    case "showcase_card":
      return [
        { key: "section_key", value: str(payload.sectionKey).trim() || "terea" },
        { key: "title", value: str(payload.title).trim() },
        { key: "brand", value: str(payload.brand).trim() },
        { key: "price", value: str(payload.price).trim() },
        { key: "revs", value: str(payload.revs).trim() },
        { key: "badge", value: str(payload.badge).trim() },
        { key: "image_url", value: str(payload.imageUrl).trim() },
        { key: "position", value: String(Number(payload.position) || 0) },
      ];
    case "testimonial":
      return [
        { key: "name", value: str(payload.name).trim() },
        { key: "role", value: str(payload.role).trim() },
        { key: "title", value: str(payload.title).trim() },
        { key: "review", value: str(payload.review).trim() },
        { key: "position", value: String(Number(payload.position) || 0) },
      ];
    case "faq_item":
      return [
        { key: "question", value: str(payload.question).trim() },
        { key: "answer", value: str(payload.answer).trim() },
        { key: "position", value: String(Number(payload.position) || 0) },
      ];
    case "home_section":
      return [
        { key: "section_key", value: str(payload.key).trim() },
        { key: "title", value: str(payload.title).trim() },
        { key: "subtitle", value: str(payload.subtitle).trim() },
        { key: "badge_text", value: str(payload.badgeText).trim() },
        { key: "products", value: JSON.stringify(Array.isArray(payload.productIds) ? payload.productIds.map(String) : []) },
      ];
    case "flavor": {
      const imageVal = await resolveImageField(str(payload.imageUrl ?? payload.image), str(payload.imageFileId) || undefined);
      return [
        { key: "name", value: str(payload.name).trim() },
        { key: "color", value: str(payload.color).trim() || "#10b981" },
        { key: "in_stock", value: payload.inStock === false ? "false" : "true" },
        { key: "image", value: imageVal || null },
      ];
    }
    case "vm_product_review":
      return [
        { key: "product", value: str(payload.product).trim() },
        { key: "author", value: str(payload.author).trim() },
        { key: "rating", value: String(Math.min(5, Math.max(1, Number(payload.rating) || 5))) },
        { key: "title", value: str(payload.title).trim() },
        { key: "body", value: str(payload.body).trim() },
        { key: "verified", value: payload.verified === false ? "false" : "true" },
        { key: "position", value: String(Number(payload.position) || 0) },
      ];
  }
}

export async function saveContentItemAction(
  kind: ContentMetaobjectType,
  payload: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requirePerm("website");
    await ensureContentDefinition(kind);
    const fields = await buildFields(kind, payload);
    const rawId = str(payload.id).trim();
    if (rawId) {
      await updateMetaobject(rawId, "", fields);
      await audit(`${kind}.update`, "metaobject", rawId);
    } else {
      const createdId = await createMetaobject(kind, fields);
      await audit(`${kind}.create`, "metaobject", createdId);
    }
    purge({ kind: "metaobject" });
    revalidatePath("/admin/content", "layout");
    return { ok: true, message: "Saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function deleteContentItemAction(kind: ContentMetaobjectType, id: string): Promise<ActionResult> {
  try {
    await requirePerm("website");
    await deleteMetaobject(id);
    await audit(`${kind}.delete`, "metaobject", id);
    purge({ kind: "metaobject" });
    revalidatePath("/admin/content", "layout");
    return { ok: true, message: "Deleted." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete." };
  }
}

export async function saveHomeSectionAction(payload: {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  badgeText: string;
  productIds: string[];
}): Promise<ActionResult> {
  return saveContentItemAction("home_section", payload);
}

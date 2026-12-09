"use server";

import { revalidatePath } from "next/cache";
import { sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { SORT_ORDERS } from "@/lib/admin/collections";
import { purge } from "@/lib/admin/purge";

export interface CollectionInfoData {
  guideHeading: string;
  guideBody: string;
}

export interface CollectionComparisonData {
  heading: string;
  featureLabel: string;
  col1Title: string;
  col2Title: string;
  rows: { feature: string; value1: string; value2: string }[];
}

export interface CollectionAuthenticityData {
  protectedHeading: string;
  protectedText: string;
  identifyHeading: string;
  points: { title: string; text: string }[];
}

export interface CollectionPackagingData {
  heading: string;
  subtitle: string;
  oldToggleLabel: string;
  oldImage: string;
  oldBadge: string;
  oldSpecsHeading: string;
  oldSpecs: string[];
  newToggleLabel: string;
  newImage: string;
  newBadge: string;
  newSpecsHeading: string;
  newSpecs: string[];
}

export interface CollectionFlavorsData {
  heading: string;
  packNote: string;
  strengthLabel: string;
  items: { name: string; color: string; profile: string; desc: string; strength: string; price: string }[];
}

export interface CollectionGuideCardData {
  heading: string;
  content: string;
  feature1Title?: string;
  feature1Text?: string;
  feature2Title?: string;
  feature2Text?: string;
  feature3Title?: string;
  feature3Text?: string;
}

export interface CollectionShopComparisonData {
  heading: string;
  intro: string;
  colFeature: string;
  colOne: string;
  colTwo: string;
  rows: { feature: string; value1: string; value2: string }[];
}

export interface CollectionWhyUsData {
  heading: string;
  bullets: string[];
  sideTitle: string;
  sideText: string;
}

export interface CollectionReviewsData {
  heading: string;
  score: string;
  scoreNote: string;
  highlight1: string;
  highlight2: string;
  highlight3: string;
  items: { author: string; rating: number; date: string; tag: string; comment: string }[];
}

export interface SaveCollectionInput {
  id: string;
  title: string;
  handle?: string;
  descriptionHtml: string;
  imageUrl: string;
  sortOrder: string;
  seoTitle: string;
  seoDescription: string;
  badge: string;
  heroSubtitle: string;
  showAsCard: boolean;
  contentHtml?: string;
  faqs: { question: string; answer: string }[];
  info?: CollectionInfoData;
  comparison?: CollectionComparisonData;
  authenticity?: CollectionAuthenticityData;
  packaging?: CollectionPackagingData;
  guideCards?: CollectionGuideCardData[];
  shopComparison?: CollectionShopComparisonData;
  whyUs?: CollectionWhyUsData;
  reviews?: CollectionReviewsData;
  flavors?: CollectionFlavorsData;
}

async function resolveFileId(imageUrl: string): Promise<number | null> {
  const clean = (imageUrl || "").trim();
  if (!clean) return null;
  if (clean.startsWith("/media/")) {
    const filename = clean.slice("/media/".length).split("?")[0];
    const rows = await sql<{ id: string }>("SELECT id::text FROM files WHERE filename = $1", [filename]);
    if (rows[0]) return Number(rows[0].id);
  }
  return null;
}

export async function saveCollectionEditorAction(
  input: SaveCollectionInput,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const me = await requirePerm("catalog");
    const cid = Number(String(input.id).split("/").pop());
    if (!cid) return { ok: false, error: "Invalid collection id." };

    const title = (input.title || "").trim();
    if (!title) return { ok: false, error: "Title is required." };

    const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const existing = (await sql<{ handle: string; image_file_id: string | null }>(
      "SELECT handle, image_file_id::text FROM collections WHERE id = $1",
      [cid],
    ))[0];
    if (!existing) return { ok: false, error: "Collection not found." };

    const nextHandle = slugify(input.handle || "") || existing.handle;
    if (nextHandle !== existing.handle) {
      const clash = await sql<{ id: string }>("SELECT id::text FROM collections WHERE handle = $1 AND id <> $2", [nextHandle, cid]);
      if (clash.length) return { ok: false, error: `URL slug "${nextHandle}" is already used by another category.` };
    }

    const sortOrder = (SORT_ORDERS as readonly string[]).includes(input.sortOrder) ? input.sortOrder : "manual";
    const imageTrim = (input.imageUrl || "").trim();
    let nextImageFileId: number | null = existing.image_file_id ? Number(existing.image_file_id) : null;
    if (!imageTrim) {
      nextImageFileId = null;
    } else if (imageTrim.startsWith("/media/")) {
      const resolved = await resolveFileId(imageTrim);
      if (resolved !== null) nextImageFileId = resolved;
    }

    const cleanFaqs = (Array.isArray(input.faqs) ? input.faqs : [])
      .filter((q) => (q.question || "").trim() !== "")
      .map((q, idx) => ({
        question: q.question.trim(),
        answer: (q.answer || "").trim(),
        position: idx,
      }));

    await tx(async (c) => {
      await c.query(
        `UPDATE collections
            SET title = $2,
                handle = $3,
                description_html = $4,
                image_file_id = $5,
                sort_order = $6,
                seo_title = $7,
                seo_description = $8,
                updated_at = now()
          WHERE id = $1`,
        [
          cid,
          title,
          nextHandle,
          input.descriptionHtml || "",
          nextImageFileId,
          sortOrder,
          (input.seoTitle || "").trim() || null,
          (input.seoDescription || "").trim() || null,
        ],
      );

      const upsertMf = async (key: string, type: string, value: string) => {
        await c.query(
          `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value, updated_at)
           VALUES ('collection', $1, 'vm', $2, $3, $4, now())
           ON CONFLICT (owner_type, owner_id, namespace, key)
           DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`,
          [cid, key, type, value],
        );
      };

      const delMf = async (key: string) => {
        await c.query("DELETE FROM metafields WHERE owner_type = 'collection' AND owner_id = $1 AND namespace = 'vm' AND key = $2", [cid, key]);
      };

      if (input.badge.trim()) await upsertMf("badge", "single_line_text_field", input.badge.trim());
      else await delMf("badge");

      if (input.heroSubtitle.trim()) await upsertMf("hero_subtitle", "single_line_text_field", input.heroSubtitle.trim());
      else await delMf("hero_subtitle");

      if (input.contentHtml?.trim()) await upsertMf("content_html", "multi_line_text_field", input.contentHtml.trim());
      else await delMf("content_html");

      await upsertMf("show_as_card", "boolean", input.showAsCard ? "true" : "false");

      if (cleanFaqs.length) await upsertMf("faqs", "json", JSON.stringify(cleanFaqs));
      else await delMf("faqs");

      if (input.info && (input.info.guideHeading.trim() || input.info.guideBody.trim())) {
        await upsertMf("info", "json", JSON.stringify(input.info));
      } else {
        await delMf("info");
      }

      if (
        input.comparison &&
        (input.comparison.heading.trim() || input.comparison.rows.some((r) => r.feature.trim()))
      ) {
        await upsertMf(
          "comparison",
          "json",
          JSON.stringify({
            ...input.comparison,
            rows: input.comparison.rows.filter((r) => r.feature.trim() || r.value1.trim() || r.value2.trim()),
          }),
        );
      } else {
        await delMf("comparison");
      }

      if (
        input.authenticity &&
        (input.authenticity.protectedHeading.trim() ||
          input.authenticity.identifyHeading.trim() ||
          input.authenticity.points.some((pt) => pt.title.trim()))
      ) {
        await upsertMf(
          "authenticity",
          "json",
          JSON.stringify({
            ...input.authenticity,
            points: input.authenticity.points.filter((pt) => pt.title.trim() || pt.text.trim()),
          }),
        );
      } else {
        await delMf("authenticity");
      }

      if (
        input.packaging &&
        (input.packaging.heading.trim() ||
          input.packaging.subtitle.trim() ||
          input.packaging.oldImage.trim() ||
          input.packaging.newImage.trim())
      ) {
        await upsertMf(
          "packaging",
          "json",
          JSON.stringify({
            ...input.packaging,
            oldSpecs: input.packaging.oldSpecs.map((s) => s.trim()).filter(Boolean),
            newSpecs: input.packaging.newSpecs.map((s) => s.trim()).filter(Boolean),
          }),
        );
      } else {
        await delMf("packaging");
      }

      if (
        input.flavors &&
        (input.flavors.heading.trim() || input.flavors.items.some((f) => f.name.trim()))
      ) {
        await upsertMf(
          "flavors",
          "json",
          JSON.stringify({
            ...input.flavors,
            items: input.flavors.items.filter((f) => f.name.trim()),
          }),
        );
      } else {
        await delMf("flavors");
      }

      const cleanGuideCards = (input.guideCards ?? []).filter((g) => g.heading.trim() || g.content.trim());
      if (cleanGuideCards.length) {
        await upsertMf("guide_cards", "json", JSON.stringify(cleanGuideCards));
      } else {
        await delMf("guide_cards");
      }

      if (
        input.shopComparison &&
        (input.shopComparison.heading.trim() || input.shopComparison.rows.some((r) => r.feature.trim()))
      ) {
        await upsertMf(
          "shop_comparison",
          "json",
          JSON.stringify({
            ...input.shopComparison,
            rows: input.shopComparison.rows.filter((r) => r.feature.trim() || r.value1.trim() || r.value2.trim()),
          }),
        );
      } else {
        await delMf("shop_comparison");
      }

      if (
        input.whyUs &&
        (input.whyUs.heading.trim() || input.whyUs.bullets.some((b) => b.trim()) || input.whyUs.sideTitle.trim())
      ) {
        await upsertMf(
          "why_us",
          "json",
          JSON.stringify({
            ...input.whyUs,
            bullets: input.whyUs.bullets.map((b) => b.trim()).filter(Boolean),
          }),
        );
      } else {
        await delMf("why_us");
      }

      if (
        input.reviews &&
        (input.reviews.heading.trim() || input.reviews.items.some((r) => r.author.trim() || r.comment.trim()))
      ) {
        await upsertMf(
          "reviews",
          "json",
          JSON.stringify({
            ...input.reviews,
            items: input.reviews.items.filter((r) => r.author.trim() || r.comment.trim()),
          }),
        );
      } else {
        await delMf("reviews");
      }

      await c.query(
        "INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'collection.update', 'collection', $2, $3)",
        [me.name, String(cid), JSON.stringify({ handle: existing.handle })],
      );
    });

    purge({ kind: "collection", handle: existing.handle }, { kind: "collection", handle: nextHandle }, { kind: "product" });
    revalidatePath("/admin/collections");
    revalidatePath(`/admin/collections/${cid}`);
    return { ok: true, message: "Collection saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save collection." };
  }
}

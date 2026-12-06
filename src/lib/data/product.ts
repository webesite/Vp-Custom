import "server-only";
import { cache } from "react";
import { gid, sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { PRODUCT_SELECT, VISIBLE, cardRating, toCard, variantAvailable, type CardProduct, type ProductRow } from "./products";
import { resolveMetafields } from "./metafields";
import { mediaUrl } from "./media";
import { getProductReviewsForStore } from "./site-config";

export type GalleryImage = { url: string; alt: string; width: number; height: number };

/** Liquid `product` on product templates. */
export type ProductPage = CardProduct & {
  seo: { title: string | null; description: string | null };
  /** product.images (full list with dimensions). */
  gallery: GalleryImage[];
  /** product.collections.first */
  firstCollection: { handle: string; url: string } | null;
  templateSuffix: string;
  /** Variant options with their values in variant order (Title-only products have none). */
  options: { name: string; values: string[] }[];
  variants: ProductVariantFull[];
};

export type ProductVariantFull = {
  id: string;
  title: string;
  price: number;
  compareAtPrice: number;
  available: boolean;
  /** Stock on hand when inventory is tracked, else null. */
  quantity: number | null;
  options: string[];
  image: string | null;
};

const loadProduct = cached(
  async (handle: string): Promise<ProductPage | null> => {
    const rows = await sql<ProductRow & { first_collection: string | null }>(
      `${PRODUCT_SELECT.replace(
        "FROM products p",
        `, (SELECT c.handle FROM collection_products cp JOIN collections c ON c.id = cp.collection_id
              WHERE cp.product_id = p.id AND c.published ORDER BY c.id LIMIT 1) AS first_collection
         FROM products p`,
      )} WHERE ${VISIBLE} AND p.handle = $1`,
      [handle],
    );
    const p = rows[0];
    if (!p) return null;
    const metafields = (await resolveMetafields("product", [Number(p.id)])).get(Number(p.id)) ?? {};
    const card = toCard(p, metafields);
    const [optRows, imgRows] = await Promise.all([
      sql<{ name: string; position: number }>("SELECT name, position FROM product_options WHERE product_id = $1 ORDER BY position", [p.id]),
      sql<{ id: string; filename: string }>(
        `SELECT v.id, COALESCE(pf.filename, f.filename) AS filename
           FROM variants v
           LEFT JOIN product_images pi ON pi.id = v.image_id AND pi.product_id = v.product_id
           LEFT JOIN files pf ON pf.id = pi.file_id
           LEFT JOIN files f ON f.id = v.image_id AND pi.id IS NULL
          WHERE v.product_id = $1 AND v.image_id IS NOT NULL`,
        [p.id],
      ),
    ]);
    const vImg = new Map(imgRows.filter((r) => r.filename).map((r) => [String(r.id), mediaUrl(r.filename)]));
    const variants: ProductVariantFull[] = (p.variants ?? []).map((v) => ({
      id: gid("ProductVariant", v.id),
      title: v.title,
      price: Number(v.price),
      compareAtPrice: Number(v.compare ?? 0),
      available: variantAvailable(v),
      quantity: v.track ? v.qty : null,
      options: (v.options ?? []).filter((o): o is string => Boolean(o)),
      image: vImg.get(String(v.id)) ?? null,
    }));
    const options = optRows
      .filter((o) => o.name.trim().toLowerCase() !== "title")
      .map((o) => ({
        name: o.name.trim(),
        values: [...new Set(variants.map((v) => v.options[o.position - 1]).filter(Boolean))],
      }))
      .filter((o) => o.values.length > 0 && !(o.values.length === 1 && o.values[0] === "Default Title"));
    let rating = cardRating(metafields);
    if (!rating) {
      const storeReviews = await getProductReviewsForStore(Number(p.id));
      if (storeReviews.length > 0) {
        const sum = storeReviews.reduce((acc, r) => acc + r.rating, 0);
        rating = { avg: Math.round((sum / storeReviews.length) * 10) / 10, count: storeReviews.length };
      }
    }
    return {
      ...card,
      rating,
      seo: { title: p.seo_title, description: p.seo_description },
      gallery: (p.images ?? []).map((i) => ({ url: mediaUrl(i.filename), alt: i.alt ?? "", width: i.width ?? 0, height: i.height ?? 0 })),
      firstCollection: p.first_collection ? { handle: p.first_collection, url: `/collections/${p.first_collection}` } : null,
      templateSuffix: p.template_suffix ?? "",
      options,
      variants,
    };
  },
  "product-page",
  [TAGS.products, TAGS.collections, TAGS.metaobjects],
);

/** Full product by handle (null when it does not exist or is hidden). Cached per request and across requests. */
export const getProduct = cache((handle: string) => loadProduct(handle));

/** Handles of a `list.product_reference` metafield value. */
export function productRefHandles(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (x && typeof x === "object" && "handle" in x ? String((x as { handle: string }).handle) : "")).filter(Boolean);
}

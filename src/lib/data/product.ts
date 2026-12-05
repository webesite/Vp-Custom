import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { PRODUCT_SELECT, VISIBLE, cardRating, toCard, type CardProduct, type ProductRow } from "./products";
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

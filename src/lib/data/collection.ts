import "server-only";
import { cache } from "react";
import { sql, gid } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { ALL_ORDER, PRODUCT_SELECT, VISIBLE, collectionOrder, rowsToCards, stripTags, type CardProduct, type ProductRow } from "./products";
import { resolveMetafields } from "./metafields";
import { mediaUrl } from "./media";

export type CollectionPage = {
  id: string;
  handle: string;
  title: string;
  url: string;
  /** Liquid `collection.description` (HTML). */
  descriptionHtml: string;
  description: string;
  image: { url: string; alt: string; width: number; height: number } | null;
  seo: { title: string | null; description: string | null };
  metafields: Record<string, unknown>;
  /** Every product in the collection, in the collection's sort order. */
  allProducts: CardProduct[];
  /** Liquid `collection.all_types` (sorted, unique). */
  allTypes: string[];
  productsCount: number;
  templateSuffix: string;
};

const types = (ps: CardProduct[]) => [...new Set(ps.map((p) => p.productType).filter(Boolean))].sort((a, b) => a.localeCompare(b));

const loadCollection = cached(
  async (handle: string): Promise<CollectionPage | null> => {
    if (handle === "all") {
      const rows = await sql<ProductRow>(`${PRODUCT_SELECT} WHERE ${VISIBLE} ORDER BY ${ALL_ORDER}`);
      const allProducts = await rowsToCards(rows);
      return {
        id: "all", handle: "all", title: "Products", url: "/collections/all", description: "", descriptionHtml: "", image: null,
        seo: { title: null, description: null }, metafields: {}, allProducts, allTypes: types(allProducts), productsCount: allProducts.length, templateSuffix: "",
      };
    }
    const c = (
      await sql<{ id: string; handle: string; title: string; description_html: string; sort_order: string; template_suffix: string | null; seo_title: string | null; seo_description: string | null; filename: string | null; image_alt: string; width: number | null; height: number | null }>(
        `SELECT c.*, f.filename, f.width, f.height FROM collections c LEFT JOIN files f ON f.id = c.image_file_id WHERE c.handle = $1 AND c.published`,
        [handle],
      )
    )[0];
    if (!c) return null;
    const rows = await sql<ProductRow>(
      `${PRODUCT_SELECT} JOIN collection_products cp ON cp.product_id = p.id WHERE cp.collection_id = $1 AND ${VISIBLE} ORDER BY ${collectionOrder(c.sort_order)}`,
      [c.id],
    );
    const allProducts = await rowsToCards(rows);
    const metafields = (await resolveMetafields("collection", [Number(c.id)])).get(Number(c.id)) ?? {};
    return {
      id: gid("Collection", c.id),
      handle: c.handle,
      title: c.title,
      url: `/collections/${c.handle}`,
      description: stripTags(c.description_html),
      descriptionHtml: c.description_html,
      image: c.filename ? { url: mediaUrl(c.filename), alt: c.image_alt, width: c.width ?? 0, height: c.height ?? 0 } : null,
      seo: { title: c.seo_title, description: c.seo_description },
      metafields,
      allProducts,
      allTypes: types(allProducts),
      productsCount: allProducts.length,
      templateSuffix: c.template_suffix ?? "",
    };
  },
  "collection-page",
  [TAGS.collections, TAGS.products, TAGS.metaobjects],
);

/** Full collection with every product (Liquid paginates the list server-side). */
export const getCollection = cache((handle: string) => loadCollection(handle));

export type Paginated<T> = { items: T[]; currentPage: number; pages: number; perPage: number };

export function paginate<T>(list: T[], page: number, perPage: number): Paginated<T> {
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: list.slice((current - 1) * perPage, current * perPage), currentPage: current, pages, perPage };
}

/** Liquid `handleize`. */
export const handleize = (s: string) =>
  s
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

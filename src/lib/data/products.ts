import "server-only";
import { sql, gid } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { resolveMetafields, type MetaObject } from "./metafields";
import { mediaUrl } from "./media";

/** Metafields every product card needs (snippets/product-card-rating.liquid). */
export const CARD_METAFIELDS = ["custom.product_reviews", "reviews.rating", "reviews.rating_count", "custom.rating", "custom.rating_count"];

/** Product shape used by cards (Liquid `product` + selected_or_first_available_variant). */
export type CardProduct = {
  id: string;
  handle: string;
  title: string;
  url: string;
  description: string;
  descriptionHtml: string;
  vendor: string;
  productType: string;
  tags: string[];
  image: { url: string; alt: string; width: number; height: number } | null;
  images: { url: string; alt: string }[];
  price: number;
  compareAtPrice: number;
  available: boolean;
  variant: { id: string; available: boolean; quantity: number | null; price: number; compareAtPrice: number; title: string } | null;
  /** Resolved metafields keyed "namespace.key". */
  metafields: Record<string, unknown>;
  /** snippets/product-card-rating.liquid result; null renders nothing. */
  rating: { avg: number; count: number } | null;
  /** How many variants (colours, flavours…) the product has. */
  variantCount: number;
  /** Options to pick on the card (e.g. Colour, Flavour, Box size) and every variant; null for single-variant products. */
  choice: CardChoice | null;
};

export type CardChoice = {
  options: { name: string; values: string[] }[];
  variants: { id: string; opts: string[]; available: boolean; quantity: number | null; price: number; compareAtPrice: number }[];
};

export type VariantRow = { id: string; title: string; price: string; compare: string | null; qty: number; policy: string; track: boolean; sku: string; options: (string | null)[] };
export type ImageRow = { filename: string; alt: string; width: number | null; height: number | null };
export type ProductRow = {
  id: string; handle: string; title: string; body_html: string; vendor: string; product_type: string; tags: string[];
  template_suffix: string | null; seo_title: string | null; seo_description: string | null; created_at: Date;
  variants: VariantRow[] | null; images: ImageRow[] | null;
  option_names?: string[] | null;
};

/** Storefront-visible products: active and published. */
export const VISIBLE = "p.status = 'active' AND p.published_at IS NOT NULL AND p.published_at <= now()";

export const PRODUCT_SELECT = `
  SELECT p.id, p.handle, p.title, p.body_html, p.vendor, p.product_type, p.tags, p.template_suffix, p.seo_title, p.seo_description, p.created_at,
    (SELECT json_agg(json_build_object('id', v.id, 'title', v.title, 'price', v.price, 'compare', v.compare_at_price, 'qty', v.inventory_qty,
        'policy', v.inventory_policy, 'track', v.track_inventory, 'sku', v.sku, 'options', json_build_array(v.option1, v.option2, v.option3)) ORDER BY v.position)
       FROM variants v WHERE v.product_id = p.id) AS variants,
    (SELECT json_agg(json_build_object('filename', f.filename, 'alt', pi.alt, 'width', f.width, 'height', f.height) ORDER BY pi.position)
       FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id) AS images,
    (SELECT json_agg(o.name ORDER BY o.position) FROM product_options o WHERE o.product_id = p.id) AS option_names
  FROM products p`;

export const variantAvailable = (v: Pick<VariantRow, "qty" | "policy" | "track">) => !v.track || v.policy === "continue" || v.qty > 0;
export const stripTags = (html: string) =>
  html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();

const round1 = (n: number) => Math.round(n * 10) / 10;
export { starsOf } from "@/lib/rating";
import { starsOf } from "@/lib/rating";

/** Port of snippets/product-card-rating.liquid. */
export function cardRating(mf: Record<string, unknown>): { avg: number; count: number } | null {
  let sum = 0;
  let count = 0;
  const reviews = mf["custom.product_reviews"];
  if (Array.isArray(reviews)) {
    for (const r of reviews as MetaObject[]) {
      const s = starsOf(r?.fields?.stars);
      if (s > 0) {
        sum += s;
        count++;
      }
    }
  }
  if (count > 0) return { avg: round1(sum / count), count };
  if (mf["reviews.rating"] != null) {
    const avg = round1(starsOf(mf["reviews.rating"]));
    return avg > 0 ? { avg, count: Number(mf["reviews.rating_count"]) || 0 } : null;
  }
  if (mf["custom.rating"] != null) {
    const avg = round1(starsOf(mf["custom.rating"]));
    return avg > 0 ? { avg, count: Number(mf["custom.rating_count"]) || 0 } : null;
  }
  return null;
}

export function toCard(p: ProductRow, metafields: Record<string, unknown>): CardProduct {
  const vs = p.variants ?? [];
  const imgs = p.images ?? [];
  const v = vs.find(variantAvailable) ?? vs[0] ?? null;
  const prices = vs.map((x) => Number(x.price));
  // Liquid product.compare_at_price = compare_at_price_min across variants that have one
  const compares = vs.map((x) => Number(x.compare ?? 0)).filter((n) => n > 0);
  const first = imgs[0];
  return {
    id: gid("Product", p.id),
    handle: p.handle,
    title: p.title,
    url: `/products/${p.handle}`,
    description: stripTags(p.body_html),
    descriptionHtml: p.body_html,
    vendor: p.vendor,
    productType: p.product_type,
    tags: p.tags,
    image: first ? { url: mediaUrl(first.filename), alt: first.alt ?? "", width: first.width ?? 0, height: first.height ?? 0 } : null,
    images: imgs.slice(0, 4).map((i) => ({ url: mediaUrl(i.filename), alt: i.alt ?? "" })),
    price: prices.length ? Math.min(...prices) : 0,
    compareAtPrice: compares.length ? Math.min(...compares) : 0,
    available: vs.some(variantAvailable),
    variant: v
      ? {
          id: gid("ProductVariant", v.id),
          title: v.title,
          available: variantAvailable(v),
          quantity: v.track ? v.qty : null,
          price: Number(v.price),
          compareAtPrice: Number(v.compare ?? 0),
        }
      : null,
    metafields,
    rating: cardRating(metafields),
    variantCount: vs.length,
    choice: cardChoice(p.option_names ?? [], vs),
  };
}

function cardChoice(names: string[], vs: VariantRow[]): CardChoice | null {
  if (vs.length < 2) return null;
  const options = names
    .map((name, i) => ({ name: name.trim(), i, values: [...new Set(vs.map((v) => (v.options ?? [])[i]).filter((x): x is string => Boolean(x && x.trim() && x !== "Default Title")))] }))
    .filter((o) => o.values.length > 0 && o.name.toLowerCase() !== "title");
  // no named options stored: one dropdown with the variant titles
  const useTitle = options.length === 0;
  return {
    options: useTitle ? [{ name: "Option", values: vs.map((v) => v.title) }] : options.map(({ name, values }) => ({ name, values })),
    variants: vs.map((v) => ({
      id: gid("ProductVariant", v.id),
      opts: useTitle ? [v.title] : options.map((o) => (v.options ?? [])[o.i] ?? ""),
      available: variantAvailable(v),
      quantity: v.track ? v.qty : null,
      price: Number(v.price),
      compareAtPrice: Number(v.compare ?? 0),
    })),
  };
}

/** Rows → cards with card metafields resolved, keeping row order. */
export async function rowsToCards(rows: ProductRow[]): Promise<CardProduct[]> {
  const mfs = await resolveMetafields("product", rows.map((r) => Number(r.id)), CARD_METAFIELDS);
  return rows.map((r) => toCard(r, mfs.get(Number(r.id)) ?? {}));
}

/** Products in the given handle order (Liquid `product_list` setting). */
export const getProductsByHandles = cached(
  async (handles: string[]): Promise<CardProduct[]> => {
    if (!handles.length) return [];
    const rows = await sql<ProductRow>(`${PRODUCT_SELECT} WHERE ${VISIBLE} AND p.handle = ANY($1::text[])`, [handles]);
    const by = new Map(rows.map((r) => [r.handle, r]));
    return rowsToCards(handles.map((h) => by.get(h)).filter((r): r is ProductRow => Boolean(r)));
  },
  "products-by-handles",
  [TAGS.products, TAGS.metaobjects],
);

export type CollectionLite = { id: string; handle: string; title: string; url: string; description: string; image: { url: string; alt: string } | null; productsCount?: number };

/** /collections/all is listed by title (A-Z, case-insensitive), as on the live store. */
export const ALL_ORDER = `lower(p.title) COLLATE "C", p.id`;

/** ORDER BY for a collection's sort order (best-selling uses sold quantity, then manual position). */
export function collectionOrder(sort: string): string {
  switch (sort) {
    case "title-ascending": return "lower(p.title) ASC, p.id";
    case "title-descending": return "lower(p.title) DESC, p.id";
    case "price-ascending": return "(SELECT min(price) FROM variants WHERE product_id = p.id) ASC, p.id";
    case "price-descending": return "(SELECT min(price) FROM variants WHERE product_id = p.id) DESC, p.id";
    case "created-ascending": return "p.created_at ASC, p.id";
    case "created-descending": return "p.created_at DESC, p.id";
    case "best-selling":
      return `(SELECT coalesce(sum((l->>'quantity')::int), 0) FROM orders o, jsonb_array_elements(o.lines) l
                WHERE o.cancelled_at IS NULL AND l->>'productId' = p.id::text) DESC, cp.position, p.id`;
    default: return "cp.position, p.id";
  }
}

/** First N products of a collection in its sort order (Liquid `collection.products`). */
export const getCollectionProducts = cached(
  async (handle: string, first = 50): Promise<{ collection: CollectionLite | null; products: CardProduct[] }> => {
    if (!handle) return { collection: null, products: [] };
    if (handle === "all") {
      const rows = await sql<ProductRow>(`${PRODUCT_SELECT} WHERE ${VISIBLE} ORDER BY ${ALL_ORDER} LIMIT $1`, [first]);
      return { collection: { id: "all", handle: "all", title: "Products", url: "/collections/all", description: "", image: null }, products: await rowsToCards(rows) };
    }
    const c = await sql<{ id: string; handle: string; title: string; description_html: string; sort_order: string; filename: string | null; image_alt: string }>(
      `SELECT c.id, c.handle, c.title, c.description_html, c.sort_order, f.filename, c.image_alt
         FROM collections c LEFT JOIN files f ON f.id = c.image_file_id WHERE c.handle = $1 AND c.published`,
      [handle],
    );
    const col = c[0];
    if (!col) return { collection: null, products: [] };
    const rows = await sql<ProductRow>(
      `${PRODUCT_SELECT} JOIN collection_products cp ON cp.product_id = p.id
        WHERE cp.collection_id = $1 AND ${VISIBLE} ORDER BY ${collectionOrder(col.sort_order)} LIMIT $2`,
      [col.id, first],
    );
    return {
      collection: {
        id: gid("Collection", col.id), handle: col.handle, title: col.title, url: `/collections/${col.handle}`,
        description: stripTags(col.description_html), image: col.filename ? { url: mediaUrl(col.filename), alt: col.image_alt } : null,
      },
      products: await rowsToCards(rows),
    };
  },
  "collection-products",
  [TAGS.collections, TAGS.products, TAGS.metaobjects],
);

/** Liquid `truncatewords` (ASCII whitespace only: a leading or inner nbsp counts as a word, as in Ruby). */
export { truncateWordsLiquid as truncateWords } from "@/lib/liquid";

/** Simple product search (title, type, vendor, tags, sku). */
export const searchProducts = cached(
  async (q: string, limit: number): Promise<CardProduct[]> => {
    const like = `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
    const rows = await sql<ProductRow>(
      `${PRODUCT_SELECT} WHERE ${VISIBLE} AND (p.title ILIKE $1 OR p.product_type ILIKE $1 OR p.vendor ILIKE $1
         OR EXISTS (SELECT 1 FROM unnest(p.tags) t WHERE t ILIKE $1) OR EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.sku ILIKE $1))
       ORDER BY (p.title ILIKE $2) DESC, p.title LIMIT $3`,
      [like, `${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`, limit],
    );
    return rowsToCards(rows);
  },
  "search-products",
  [TAGS.products],
);

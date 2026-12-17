import "server-only";
import { cache } from "react";
import { gid, parseGid, sql } from "@/lib/db";
import { cached, TAGS } from "./cache";

export interface SiteSettings {
  announcements?: string[];
  phone?: string;
  footerText?: string;
  logoUrl?: string;
  theme?: {
    searchPlaceholder?: string;
    newsletterText?: string;
    topbarLinks?: { label: string; url: string }[];
    footerLinks?: { title: string; links: { label: string; url: string }[] }[];
    megaBanner?: { badge?: string; title?: string; subtitle?: string; href?: string };
    megaCategories?: { handle: string; title?: string; subtitle?: string; icon?: string }[];
    colors?: { preset?: string };
    fonts?: { heading?: string; body?: string };
    /** Desktop logo height, home section spacing (px) and the "View all" button colour. Empty = default. */
    layout?: { logoDesktop?: string; sectionGap?: string; sectionGapMobile?: string; buttonColor?: string };
  };
  /** Cart drawer and product card texts (see src/lib/store-ui.ts). */
  ui?: { cart?: Record<string, unknown>; card?: Record<string, unknown> };
  home?: {
    promoBanners?: { eyebrow?: string; title?: string; desc?: string; buttonText?: string; buttonLink?: string; image?: string }[];
    categoryTiles?: { title?: string; subtitle?: string; collection?: string; tag?: string; color?: string }[];
    features?: { icon?: string; title?: string; desc?: string }[];
    trustStats?: { customers?: number; reviews?: number };
    sectionVisibility?: Record<string, boolean>;
    sectionOrder?: string[];
  };
  checkout?: {
    freeShippingThreshold?: string | number;
    deliveryFee?: string | number;
    minOrderAmount?: string | number;
    vatNote?: string;
    cityPromises?: { city: string; promise: string }[];
    paymentLabels?: { key: string; label: string }[];
    heading?: string;
    confirmNote?: string;
    trustPoints?: string[];
    helpWhatsapp?: string;
    buttonLabel?: string;
  };
  productPage?: {
    trustBadges?: { icon: string; title: string; sub: string }[];
    shippingText?: string;
    shippingTabHtml?: string;
    returnText?: string;
    reviewHighlights?: string[];
    specOrder?: string[];
    deliveryNote?: string;
    lowStockAt?: string | number;
    addLabel?: string;
    buyLabel?: string;
    showWhatsapp?: boolean;
    showColour?: boolean;
    whatsappNumber?: string;
    /** "Frequently bought together" box on the product page. */
    showTogether?: boolean;
    togetherTitle?: string;
  };
  collectionPage?: {
    itemsPerPage?: string | number;
    compareLimit?: string | number;
    sortOptions?: { value: string; label: string }[];
    puffBuckets?: { id: string; label: string; min: number | null; max: number | null }[];
    flavorFamilies?: { id: string; name: string; desc: string }[];
    quizSteps?: { title: string }[];
    shopAllHero?: { title?: string; subtitle?: string; image?: string };
    filters?: { colour?: boolean; brand?: boolean; price?: boolean };
    quickPicks?: { label: string; filter: string }[];
  };
  blog?: {
    categories?: string[];
    categoryColors?: Record<string, string>;
  };
  pages?: {
    aboutValues?: { icon: string; title: string; text: string }[];
    aboutStats?: { icon: string; value: string; label: string }[];
    contactCards?: { icon: string; title: string; value: string; sub: string; href: string }[];
    pageHeroSubtitles?: Record<string, string>;
  };
}

export interface PageSeo {
  title?: string;
  description?: string;
  image?: string;
}

export interface SeoSettingsResult {
  pages: Record<string, PageSeo>;
  favicon: string;
  appleIcon: string;
  titleSuffix: string;
  defaultDescription: string;
  ogImage: string;
  robotsExtra: string;
}

export interface TrackingConfig {
  gaId: string;
  gtmId: string;
  gscCode: string;
  metaPixelId: string;
  clarityId: string;
}

export interface DiscountCode {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minOrder: number;
  active: boolean;
  note: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  slug: string;
  role: string;
  bio: string;
  photo: string;
  expertise: string[];
  links: { label: string; url: string }[];
}

export type ContentItemType = "hero_slide" | "home_section" | "showcase_card" | "testimonial" | "faq_item";

export interface ContentItem {
  id: string;
  handle: string;
  type: ContentItemType;
  fields: Record<string, string>;
  files: Record<string, string>;
}

export interface StoreFlavor {
  id: string;
  handle: string;
  name: string;
  color: string;
  inStock: boolean;
  image: string;
}

export interface StoreProductReview {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  createdAt: string;
}

async function readSettingRow<T>(key: string): Promise<T | null> {
  const rows = await sql<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]).catch(() => []);
  return rows[0]?.value ?? null;
}

async function resolveFileUrls(fileIds: Set<number>): Promise<Map<number, string>> {
  if (!fileIds.size) return new Map();
  const files = await sql<{ id: string; filename: string }>(
    "SELECT id::text, filename FROM files WHERE id = ANY($1::bigint[])",
    [[...fileIds]]
  ).catch(() => []);
  return new Map(files.map((f) => [Number(f.id), `/media/${f.filename}`]));
}

export const getSiteSettings = cache(
  cached(
    async (): Promise<SiteSettings> => (await readSettingRow<SiteSettings>("site_settings")) ?? {},
    "site_settings",
    [TAGS.shop]
  )
);

export const getSeoSettings = cache(
  cached(
    async (): Promise<SeoSettingsResult> => {
      const [seoSettings, seoConfig] = await Promise.all([
        readSettingRow<{ pages?: Record<string, PageSeo>; favicon?: string; appleIcon?: string }>("seo_settings"),
        readSettingRow<{ titleSuffix?: string; defaultDescription?: string; ogImage?: string; robotsExtra?: string }>("seo_config"),
      ]);
      return {
        pages: seoSettings?.pages ?? {},
        favicon: seoSettings?.favicon || "",
        appleIcon: seoSettings?.appleIcon || "",
        titleSuffix: seoConfig?.titleSuffix || "",
        defaultDescription: seoConfig?.defaultDescription || "",
        ogImage: seoConfig?.ogImage || "",
        robotsExtra: seoConfig?.robotsExtra || "",
      };
    },
    "seo_settings_combined",
    [TAGS.shop]
  )
);

export const getTrackingConfig = cache(
  cached(
    async (): Promise<TrackingConfig> => {
      const v = await readSettingRow<Partial<TrackingConfig>>("tracking");
      return {
        gaId: v?.gaId || "",
        gtmId: v?.gtmId || "",
        gscCode: v?.gscCode || "",
        metaPixelId: v?.metaPixelId || "",
        clarityId: v?.clarityId || "",
      };
    },
    "tracking_config",
    [TAGS.shop]
  )
);

export const getDiscountsConfig = cache(
  cached(
    async (): Promise<DiscountCode[]> => {
      const rows = await readSettingRow<DiscountCode[]>("discounts");
      return Array.isArray(rows) ? rows : [];
    },
    "discounts_config",
    [TAGS.shop]
  )
);

export const getBlogAuthors = cache(
  cached(
    async (): Promise<BlogAuthor[]> => {
      const rows = await readSettingRow<BlogAuthor[]>("blog_authors");
      return Array.isArray(rows) ? rows : [];
    },
    "blog_authors_config",
    [TAGS.shop]
  )
);

export const getContentItems = cached(
  async (type: ContentItemType): Promise<ContentItem[]> => {
    const rows = await sql<{ id: string; handle: string; fields: Record<string, unknown> | null }>(
      `SELECT id::text, handle, fields
         FROM metaobjects
        WHERE type = $1
        ORDER BY COALESCE(NULLIF(fields->>'position', '')::int, 0), id`,
      [type]
    ).catch(() => []);

    const fileIds = new Set<number>();
    for (const r of rows) {
      for (const val of Object.values(r.fields ?? {})) {
        if (val == null) continue;
        const n = parseGid(String(val), "MediaImage");
        if (n !== null) fileIds.add(n);
      }
    }
    const urlById = await resolveFileUrls(fileIds);

    return rows.map((r) => {
      const raw = r.fields ?? {};
      const fields: Record<string, string> = {};
      const files: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw)) {
        if (v == null) continue;
        const str = String(v);
        fields[k] = str;
        const n = parseGid(str, "MediaImage");
        if (n !== null) {
          const resolved = urlById.get(n);
          if (resolved) files[k] = resolved;
        } else if ((k === "image" || k === "image_url") && (str.startsWith("/") || str.startsWith("https://"))) {
          files[k] = str;
        }
      }
      return { id: gid("Metaobject", r.id), handle: r.handle, type, fields, files };
    });
  },
  "content_items",
  [TAGS.metaobjects, TAGS.theme]
);

export const getFlavorsForStore = cache(
  cached(
    async (): Promise<StoreFlavor[]> => {
      const rows = await sql<{ id: string; handle: string; fields: Record<string, unknown> | null }>(
        `SELECT id::text, handle, fields
           FROM metaobjects
          WHERE type = 'flavor'
          ORDER BY COALESCE(NULLIF(fields->>'position', '')::int, 0), id`
      ).catch(() => []);

      const fileIds = new Set<number>();
      for (const r of rows) {
        const img = r.fields?.image;
        if (img != null) {
          const n = parseGid(String(img), "MediaImage");
          if (n !== null) fileIds.add(n);
        }
      }
      const urlById = await resolveFileUrls(fileIds);

      return rows.map((r) => {
        const f = r.fields ?? {};
        const imgVal = f.image != null ? String(f.image) : "";
        const n = parseGid(imgVal, "MediaImage");
        const image = n !== null ? urlById.get(n) || "" : imgVal.startsWith("/") || imgVal.startsWith("https://") ? imgVal : "";
        return {
          id: gid("Metaobject", r.id),
          handle: r.handle,
          name: String(f.name ?? r.handle),
          color: String(f.color ?? ""),
          inStock: String(f.in_stock ?? "true") !== "false",
          image,
        };
      });
    },
    "store_flavors",
    [TAGS.metaobjects]
  )
);

export const getProductReviewsForStore = cached(
  async (productId: number): Promise<StoreProductReview[]> => {
    const prodGid = gid("Product", productId);
    const [dbRows, moRows] = await Promise.all([
      sql<{ id: string; author_name: string; rating: number; title: string; body: string; verified: boolean; created_at: Date }>(
        `SELECT id::text, author_name, rating, title, body, verified, created_at
           FROM product_reviews
          WHERE product_id = $1 AND status = 'approved'
          ORDER BY created_at DESC`,
        [productId]
      ).catch(() => []),
      sql<{ id: string; fields: Record<string, unknown> | null; updated_at: Date }>(
        `SELECT id::text, fields, updated_at
           FROM metaobjects
          WHERE type = 'vm_product_review' AND (fields->>'product' = $1 OR fields->>'product' = $2)
          ORDER BY COALESCE(NULLIF(fields->>'position', '')::int, 0), id`,
        [prodGid, String(productId)]
      ).catch(() => []),
    ]);

    const out: StoreProductReview[] = dbRows.map((r) => ({
      id: r.id,
      author: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verified: r.verified,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));

    for (const m of moRows) {
      const f = m.fields ?? {};
      out.push({
        id: `mo-${m.id}`,
        author: String(f.author ?? "Verified Buyer"),
        rating: Math.min(5, Math.max(1, Number(f.rating ?? 5) || 5)),
        title: String(f.title ?? ""),
        body: String(f.body ?? ""),
        verified: String(f.verified ?? "true") !== "false",
        createdAt: m.updated_at instanceof Date ? m.updated_at.toISOString() : String(m.updated_at),
      });
    }
    return out;
  },
  "product_reviews_store",
  [TAGS.products, TAGS.metaobjects]
);

async function readVmMetafields(ownerType: "page" | "collection", ownerId: number): Promise<Record<string, unknown>> {
  const rows = await sql<{ key: string; value: string }>(
    `SELECT key, value
       FROM metafields
      WHERE owner_type = $1 AND owner_id = $2 AND namespace = 'vm'`,
    [ownerType, ownerId]
  ).catch(() => []);
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      out[r.key] = r.value;
    }
  }
  return out;
}

export const getPageVmMetafields = cached(
  async (pageId: number): Promise<Record<string, unknown>> => readVmMetafields("page", pageId),
  "page_vm_metafields",
  [TAGS.pages, TAGS.metaobjects]
);

export const getCollectionVmMetafields = cached(
  async (collectionId: number): Promise<Record<string, unknown>> => readVmMetafields("collection", collectionId),
  "collection_vm_metafields",
  [TAGS.collections, TAGS.metaobjects]
);

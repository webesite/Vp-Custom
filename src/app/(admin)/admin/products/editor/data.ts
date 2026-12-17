import "server-only";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/data/media";
import { isInventoryTracked } from "../../stock/data";

export interface EditorCollection {
  id: string;
  title: string;
  handle: string;
  productCount: number;
}

export interface EditorFlavor {
  id: string;
  name: string;
  color: string;
  inStock: boolean;
  image: string;
}

export interface EditorContext {
  collections: EditorCollection[];
  flavors: EditorFlavor[];
  tracked: boolean;
}

export interface AdminProductMedia {
  id: string;
  fileId: string;
  url: string;
  altText: string;
}

export interface AdminProductVariant {
  id: string;
  title: string;
  price: string;
  compareAtPrice: string;
  sku: string;
  inventoryQuantity: number;
  inventoryPolicy: string;
  trackInventory: boolean;
  selectedOptions: { name: string; value: string }[];
  media: { id: string; url: string }[];
}

export interface AdminProductFaq {
  id?: string;
  question: string;
  answer: string;
  position: number;
}

export interface AdminProductFeatureCard {
  eyebrow: string;
  headingTop: string;
  headingAccent: string;
  headingTag: string;
  gradient: string;
  body: string;
  flip: boolean;
  imageUrl: string;
  extrasStyle: string;
  extras: string;
}

export interface AdminProductReview {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
}

export interface AdminProductDetail {
  id: string;
  numericId: string;
  title: string;
  handle: string;
  descriptionHtml: string;
  seoTitle: string;
  seoDescription: string;
  vendor: string;
  productType: string;
  tags: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  options: { id: string; name: string; values: string[] }[];
  variants: AdminProductVariant[];
  media: AdminProductMedia[];
  collections: string[];
  vape: Record<string, string>;
  /** vape.content_html: clean article shown in the "Page content" section. */
  contentHtml: string;
  faqs: AdminProductFaq[];
  featureCards: AdminProductFeatureCard[];
  reviews: AdminProductReview[];
  related: { handle: string; title: string }[];
  /** custom.addons: products offered as tick-box extras on the product page. */
  addons: { handle: string; title: string }[];
}

export async function editorContext(): Promise<EditorContext> {
  const [cols, flavorRows, tracked] = await Promise.all([
    sql<{ id: string; title: string; handle: string; n: string }>(
      `SELECT c.id::text, c.title, c.handle,
              (SELECT count(*) FROM collection_products cp WHERE cp.collection_id = c.id)::text AS n
         FROM collections c
        ORDER BY lower(c.title) ASC, c.id ASC`,
    ),
    sql<{ id: string; fields: Record<string, string> }>(
      "SELECT id::text, fields FROM metaobjects WHERE type = 'flavor' ORDER BY id ASC LIMIT 100",
    ).catch(() => []),
    isInventoryTracked(),
  ]);

  return {
    tracked,
    collections: cols.map((c) => ({
      id: c.id,
      title: c.title,
      handle: c.handle,
      productCount: parseInt(c.n, 10) || 0,
    })),
    flavors: flavorRows.map((f) => ({
      id: f.id,
      name: String(f.fields?.name ?? ""),
      color: String(f.fields?.color ?? ""),
      inStock: f.fields?.in_stock !== "false",
      image: String(f.fields?.image ?? ""),
    })),
  };
}

export async function getAdminProductDetail(numericId: string): Promise<AdminProductDetail | null> {
  const pid = Number(numericId);
  if (!Number.isInteger(pid) || pid <= 0) return null;

  const pRows = await sql<{
    id: string;
    handle: string;
    title: string;
    body_html: string;
    vendor: string;
    product_type: string;
    tags: string[];
    status: string;
    seo_title: string | null;
    seo_description: string | null;
  }>(
    `SELECT id::text, handle, title, body_html, vendor, product_type, tags, status, seo_title, seo_description
       FROM products WHERE id = $1`,
    [pid],
  );
  const p = pRows[0];
  if (!p) return null;

  const [optRows, varRows, imgRows, colRows, mfRows, revRows] = await Promise.all([
    sql<{ position: number; name: string }>(
      "SELECT position, name FROM product_options WHERE product_id = $1 ORDER BY position ASC",
      [pid],
    ),
    sql<{
      id: string;
      title: string;
      option1: string | null;
      option2: string | null;
      option3: string | null;
      sku: string;
      price: string;
      compare_at_price: string | null;
      inventory_qty: number;
      inventory_policy: string;
      track_inventory: boolean;
      image_id: string | null;
    }>(
      `SELECT id::text, title, option1, option2, option3, sku, price::text, compare_at_price::text,
              inventory_qty, inventory_policy, track_inventory, image_id::text
         FROM variants WHERE product_id = $1 ORDER BY position ASC, id ASC`,
      [pid],
    ),
    sql<{ id: string; file_id: string; filename: string; alt: string }>(
      `SELECT pi.id::text, pi.file_id::text, f.filename, pi.alt
         FROM product_images pi
         JOIN files f ON f.id = pi.file_id
        WHERE pi.product_id = $1
        ORDER BY pi.position ASC, pi.id ASC`,
      [pid],
    ),
    sql<{ collection_id: string }>(
      "SELECT collection_id::text FROM collection_products WHERE product_id = $1 ORDER BY position ASC",
      [pid],
    ),
    sql<{ namespace: string; key: string; value: string }>(
      "SELECT namespace, key, value FROM metafields WHERE owner_type = 'product' AND owner_id = $1",
      [pid],
    ),
    sql<{ id: string; author_name: string; rating: number; title: string; body: string; verified: boolean }>(
      "SELECT id::text, author_name, rating, title, body, verified FROM product_reviews WHERE product_id = $1 ORDER BY id ASC",
      [pid],
    ),
  ]);

  const media: AdminProductMedia[] = imgRows.map((m) => ({
    id: m.id,
    fileId: m.file_id,
    url: mediaUrl(m.filename),
    altText: m.alt || "",
  }));
  const mediaById = new Map(media.map((m) => [m.id, m]));

  // Derive options & distinct values in order of appearance
  const optNames = optRows.map((o) => o.name);
  const options: { id: string; name: string; values: string[] }[] = optNames.map((name, idx) => {
    const vals: string[] = [];
    for (const v of varRows) {
      const val = idx === 0 ? v.option1 : idx === 1 ? v.option2 : v.option3;
      if (val && !vals.includes(val)) vals.push(val);
    }
    return { id: `${pid}/option/${idx + 1}`, name, values: vals };
  });

  const variants: AdminProductVariant[] = varRows.map((v) => {
    const optVals = [v.option1, v.option2, v.option3];
    const selectedOptions = optNames.map((name, idx) => ({
      name,
      value: optVals[idx] ?? "",
    })).filter((o) => o.value !== "");
    const img = v.image_id ? mediaById.get(v.image_id) : undefined;
    return {
      id: v.id,
      title: v.title,
      price: v.price ?? "0",
      compareAtPrice: v.compare_at_price && parseFloat(v.compare_at_price) > 0 ? v.compare_at_price : "",
      sku: v.sku || "",
      inventoryQuantity: Number(v.inventory_qty ?? 0),
      inventoryPolicy: v.inventory_policy || "deny",
      trackInventory: Boolean(v.track_inventory),
      selectedOptions,
      media: img ? [{ id: img.id, url: img.url }] : [],
    };
  });

  const vape: Record<string, string> = {};
  let relatedRaw = "";
  let addonsRaw = "";
  let legacyRelatedRaw = "";
  let legacyFaqRaw = "";
  let legacyReviewsRaw = "";
  let legacySpecsRaw = "";
  let legacyFaqText = "";
  let legacyTechSpecsText = "";
  let legacyShortDesc = "";
  let legacyFeatureCardsRaw = "";
  for (const m of mfRows) {
    if (m.namespace === "vape") {
      vape[m.key] = m.value;
    } else if (m.namespace === "custom" && m.key === "related_products") {
      relatedRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "addons") {
      addonsRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "product_recommendations") {
      legacyRelatedRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "product_faq") {
      legacyFaqRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "product_reviews") {
      legacyReviewsRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "product_specs") {
      legacySpecsRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "product_featured_card") {
      legacyFeatureCardsRaw = m.value;
    } else if (m.namespace === "custom" && m.key === "faq_text") {
      legacyFaqText = m.value;
    } else if (m.namespace === "custom" && m.key === "technical_specs_text") {
      legacyTechSpecsText = m.value;
    } else if (m.namespace === "custom" && m.key === "product_short_description") {
      legacyShortDesc = m.value;
    }
  }

  const parseMetaobjectIds = (raw: string): number[] => {
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw) as unknown[];
      if (!Array.isArray(arr)) return [];
      return arr
        .map((g) => {
          const m = /(\d+)$/.exec(String(g));
          return m ? Number(m[1]) : 0;
        })
        .filter((n) => n > 0);
    } catch {
      return [];
    }
  };

  let faqs: AdminProductFaq[] = [];
  if (vape.faqs) {
    try {
      const parsed = JSON.parse(vape.faqs) as unknown[];
      if (Array.isArray(parsed)) {
        faqs = parsed
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((x, idx) => ({
            question: String(x.question ?? ""),
            answer: String(x.answer ?? ""),
            position: Number(x.position ?? idx),
          }));
      }
    } catch {
      faqs = [];
    }
  }

  const legacyFaqIds = !faqs.length ? parseMetaobjectIds(legacyFaqRaw) : [];
  const legacyReviewIds = !revRows.length ? parseMetaobjectIds(legacyReviewsRaw) : [];
  const legacySpecIds = !vape.custom_specs ? parseMetaobjectIds(legacySpecsRaw) : [];
  let featureCards: AdminProductFeatureCard[] = [];
  if (vape.feature_cards) {
    try {
      const parsed = JSON.parse(vape.feature_cards) as unknown[];
      if (Array.isArray(parsed)) {
        featureCards = parsed
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
          .map((x) => ({
            eyebrow: String(x.eyebrow ?? ""),
            headingTop: String(x.headingTop ?? ""),
            headingAccent: String(x.headingAccent ?? ""),
            headingTag: String(x.headingTag ?? "h2"),
            gradient: String(x.gradient ?? "orange"),
            body: String(x.body ?? ""),
            flip: Boolean(x.flip),
            imageUrl: String(x.imageUrl ?? ""),
            extrasStyle: String(x.extrasStyle ?? "checklist"),
            extras: String(x.extras ?? ""),
          }));
      }
    } catch {
      featureCards = [];
    }
  }
  const legacyFeatureCardIds = !featureCards.length ? parseMetaobjectIds(legacyFeatureCardsRaw) : [];
  const allLegacyMoIds = [...new Set([...legacyFaqIds, ...legacyReviewIds, ...legacySpecIds, ...legacyFeatureCardIds])];
  const moById = new Map<number, Record<string, string>>();
  if (allLegacyMoIds.length) {
    const moRows = await sql<{ id: string; fields: Record<string, string> }>(
      "SELECT id::text, fields FROM metaobjects WHERE id = ANY($1::bigint[])",
      [allLegacyMoIds],
    ).catch(() => []);
    for (const r of moRows) moById.set(Number(r.id), r.fields ?? {});
  }

  if (!faqs.length && legacyFaqIds.length) {
    faqs = legacyFaqIds
      .map((id, idx) => {
        const f = moById.get(id);
        if (!f || (!f.question && !f.answer)) return null;
        return {
          question: String(f.question ?? ""),
          answer: String(f.answer ?? ""),
          position: idx,
        };
      })
      .filter((x): x is AdminProductFaq => Boolean(x));
  }

  let reviews: AdminProductReview[] = revRows.map((r) => ({
    id: r.id,
    author: r.author_name,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verified: r.verified,
  }));
  if (!reviews.length && legacyReviewIds.length) {
    reviews = legacyReviewIds
      .map((id) => {
        const f = moById.get(id);
        if (!f || (!f.customer_name && !f.quote)) return null;
        let rating = 5;
        if (f.stars) {
          try {
            const parsed = JSON.parse(f.stars) as { value?: string | number };
            if (parsed?.value != null) rating = Math.max(1, Math.min(5, Math.round(Number(parsed.value))));
          } catch {
            const n = Number(f.stars);
            if (!Number.isNaN(n) && n > 0) rating = Math.max(1, Math.min(5, Math.round(n)));
          }
        }
        return {
          id: `legacy-${id}`,
          author: String(f.customer_name ?? "Verified Customer"),
          rating,
          title: "",
          body: String(f.quote ?? ""),
          verified: true,
        };
      })
      .filter((x): x is AdminProductReview => Boolean(x));
  }

  if (!faqs.length && legacyFaqText.trim()) {
    faqs = legacyFaqText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const [q, ...rest] = line.split("|");
        return { question: (q ?? "").trim(), answer: rest.join("|").trim(), position: idx };
      })
      .filter((f) => f.question);
  }

  if (!vape.short_description && legacyShortDesc.trim()) {
    vape.short_description = legacyShortDesc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  if (!vape.custom_specs) {
    const rawSpecItems: { name: string; value: string }[] = legacySpecIds.length
      ? legacySpecIds
          .map((id) => {
            const f = moById.get(id);
            return f?.label ? { name: String(f.label), value: String(f.spec_value ?? "") } : null;
          })
          .filter((x): x is { name: string; value: string } => Boolean(x))
      : legacyTechSpecsText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => {
            const parts = l.split("|");
            return parts.length >= 3
              ? { name: parts[1].trim(), value: parts.slice(2).join("|").trim() }
              : parts.length === 2
                ? { name: parts[0].trim(), value: parts[1].trim() }
                : null;
          })
          .filter((x): x is { name: string; value: string } => Boolean(x && x.name));

    const labelToVapeKey = (label: string): string | null => {
      const l = label.toLowerCase().trim();
      if (l.includes("battery")) return "battery_capacity";
      if (l.includes("charging")) return "charging_type";
      if (l.includes("e-liquid") || l.includes("pod capacity") || l.includes("liquid capacity")) return "e_liquid_capacity";
      if (l.includes("puff count") || l === "puffs") return "puffs";
      if (l.includes("puff range")) return "puff_range";
      if (l.includes("nicotine")) return "nicotine_strength";
      if (l.includes("coil")) return "coil_type";
      if (l.includes("activation")) return "activation";
      if (l.includes("vg/pg") || l.includes("vg pg")) return "vg_pg_ratio";
      return null;
    };

    const extraSpecs: { name: string; value: string; featured: boolean }[] = [];
    for (const item of rawSpecItems) {
      const vk = labelToVapeKey(item.name);
      if (vk && !vape[vk]) {
        vape[vk] = item.value;
      } else {
        extraSpecs.push({ name: item.name, value: item.value, featured: true });
      }
    }
    if (extraSpecs.length) vape.custom_specs = JSON.stringify(extraSpecs);
  }

  if (!featureCards.length && legacyFeatureCardIds.length) {
    const fileIds = legacyFeatureCardIds
      .map((id) => {
        const img = moById.get(id)?.image ?? "";
        const m = /MediaImage\/(\d+)$/.exec(String(img));
        return m ? Number(m[1]) : 0;
      })
      .filter((n) => n > 0);
    const fileMap = new Map<number, string>();
    if (fileIds.length) {
      const fRows = await sql<{ id: string; filename: string }>(
        "SELECT id::text, filename FROM files WHERE id = ANY($1::bigint[])",
        [fileIds],
      ).catch(() => []);
      for (const fr of fRows) fileMap.set(Number(fr.id), mediaUrl(fr.filename));
    }
    featureCards = legacyFeatureCardIds
      .map((id) => {
        const f = moById.get(id);
        if (!f) return null;
        const m = /MediaImage\/(\d+)$/.exec(String(f.image ?? ""));
        const resolvedImg = m ? (fileMap.get(Number(m[1])) ?? "") : String(f.image ?? "");
        return {
          eyebrow: String(f.eyebrow ?? ""),
          headingTop: String(f.heading_top ?? ""),
          headingAccent: String(f.heading_accent ?? ""),
          headingTag: String(f.header_tag ?? "h2"),
          gradient: String(f.gradient ?? "orange"),
          body: String(f.body ?? ""),
          flip: String(f.flip ?? "") === "true",
          imageUrl: resolvedImg,
          extrasStyle: String(f.extras_style ?? "checklist"),
          extras: String(f.extras ?? ""),
        };
      })
      .filter((x): x is AdminProductFeatureCard => Boolean(x));
  }

  const refsToProducts = async (raw: string) => {
    try {
      const ids = (JSON.parse(raw) as unknown[]).map((g) => Number(/(\d+)$/.exec(String(g))?.[1] ?? 0)).filter((n) => n > 0);
      if (!ids.length) return [];
      const rows = await sql<{ id: string; handle: string; title: string }>("SELECT id::text, handle, title FROM products WHERE id = ANY($1::bigint[])", [ids]);
      const byId = new Map(rows.map((r) => [Number(r.id), { handle: r.handle, title: r.title }]));
      return ids.map((i) => byId.get(i)).filter((x): x is { handle: string; title: string } => Boolean(x));
    } catch {
      return [];
    }
  };
  const addons = addonsRaw ? await refsToProducts(addonsRaw) : [];
  let related: { handle: string; title: string }[] = [];
  const effRelatedRaw = relatedRaw || legacyRelatedRaw;
  if (effRelatedRaw) {
    try {
      const gids = JSON.parse(effRelatedRaw) as unknown[];
      const relIds = Array.isArray(gids)
        ? gids
            .map((g) => {
              const m = /(\d+)$/.exec(String(g));
              return m ? Number(m[1]) : 0;
            })
            .filter((n) => n > 0)
        : [];
      if (relIds.length) {
        const relRows = await sql<{ id: string; handle: string; title: string }>(
          "SELECT id::text, handle, title FROM products WHERE id = ANY($1::bigint[])",
          [relIds],
        );
        const byId = new Map(relRows.map((r) => [Number(r.id), { handle: r.handle, title: r.title }]));
        related = relIds.map((rid) => byId.get(rid)).filter((x): x is { handle: string; title: string } => Boolean(x));
      }
    } catch {
      related = [];
    }
  }

  const upStatus = p.status.toUpperCase();
  const status: "ACTIVE" | "DRAFT" | "ARCHIVED" =
    upStatus === "ACTIVE" || upStatus === "ARCHIVED" ? upStatus : "DRAFT";

  return {
    id: p.id,
    numericId: p.id,
    title: p.title,
    handle: p.handle,
    descriptionHtml: p.body_html || "",
    seoTitle: p.seo_title || "",
    seoDescription: p.seo_description || "",
    vendor: p.vendor || "",
    productType: p.product_type || "",
    tags: (p.tags ?? []).join(", "),
    status,
    options,
    variants,
    media,
    collections: colRows.map((c) => c.collection_id),
    vape,
    contentHtml: vape.content_html ?? "",
    faqs,
    featureCards,
    reviews,
    related,
    addons,
  };
}

import Link from "next/link";
import type { SectionProps } from "../index";
import { imageUrl, refHandle, str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { getBrandLogos } from "@/lib/data/brand-logos";
import { formatMoney } from "@/lib/money-format";
import { getMoneyFormats } from "@/lib/data/shop";
import { parseGid, sql } from "@/lib/db";
import { getCollectionVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { CollectionBrowser, type BrowserItem } from "./CollectionBrowser";
import { parseKitSpecsFromMetafields, specFilterValues, type CustomSpecRow } from "@/lib/kit-specs";
import { cardNeedsChoice, cardStrengths } from "@/components/product/ProductCard";

/** Keyword → colour family, so "Midnight Black" and "Carbon Fibre Grey" land in Black / Silver & Grey. */
const FAMILY_WORDS: [string, string[]][] = [
  ["black", ["black", "carbon", "midnight", "knight", "space", "shadow", "fiber"]],
  ["white", ["white", "ivory", "pearl", "nacre", "crystal"]],
  ["grey", ["grey", "gray", "silver", "platinum", "metal", "mirror"]],
  ["blue", ["blue", "teal", "cyan", "navy", "sapphire", "abyss"]],
  ["green", ["green", "mint", "moss", "forest", "celadon"]],
  ["red", ["red", "ruby"]],
  ["pink", ["pink", "rose"]],
  ["purple", ["purple", "violet", "lilac", "lavender", "iris"]],
  ["orange", ["orange", "coral"]],
  ["yellow", ["yellow", "lemon"]],
  ["gold", ["gold", "golden", "champagne", "amber"]],
  ["brown", ["brown", "mocha", "cocoa", "bronze"]],
];
function familiesOf(values: string[]) {
  const out = new Set<string>();
  for (const v of values) {
    const words = v.toLowerCase().split(/[^a-z]+/);
    for (const [fam, keys] of FAMILY_WORDS) if (keys.some((k) => words.includes(k))) out.add(fam);
  }
  return [...out];
}

/** Variant option values per product id and option name (e.g. Colour, Flavour, Nicotine Strength). */
async function optionValues(ids: number[]) {
  const out = new Map<number, Record<string, string[]>>();
  if (!ids.length) return out;
  const rows = await sql<{ product_id: string; name: string; values: (string | null)[] }>(
    `SELECT o.product_id, o.name, array_agg(DISTINCT CASE o.position WHEN 1 THEN v.option1 WHEN 2 THEN v.option2 ELSE v.option3 END) AS values
       FROM product_options o JOIN variants v ON v.product_id = o.product_id
      WHERE o.product_id = ANY($1::bigint[]) AND lower(o.name) <> 'title'
      GROUP BY o.product_id, o.name`,
    [ids],
  );
  for (const r of rows) {
    const id = Number(r.product_id);
    const values = (r.values || []).filter((v): v is string => Boolean(v && v.trim() && v !== "Default Title"));
    if (values.length) out.set(id, { ...(out.get(id) ?? {}), [r.name.trim()]: values });
  }
  return out;
}
const isColour = (name: string) => /^colou?rs?$/i.test(name.trim());

/** Batched spec metafields for all collection products so sidebar filters read live Admin specs directly. */
async function productSpecMetafields(ids: number[]) {
  const out = new Map<number, { custom: CustomSpecRow[]; std: Record<string, string> }>();
  if (!ids.length) return out;
  const rows = await sql<{ owner_id: string; key: string; value: string }>(
    `SELECT owner_id::text, key, value
       FROM metafields
      WHERE owner_type = 'product'
        AND owner_id = ANY($1::bigint[])
        AND namespace = 'vape'
        AND key IN ('custom_specs', 'battery_capacity', 'e_liquid_capacity', 'coil_type')`,
    [ids],
  ).catch((e) => {
    console.error("[collection] spec filters skipped:", e instanceof Error ? e.message : e);
    return [] as { owner_id: string; key: string; value: string }[];
  });
  for (const r of rows) {
    const id = Number(r.owner_id);
    const entry = out.get(id) ?? { custom: [], std: {} };
    if (r.key === "custom_specs") {
      try {
        const parsed: unknown = JSON.parse(r.value);
        if (Array.isArray(parsed)) entry.custom = parsed as CustomSpecRow[];
      } catch {
        /* ignore invalid json */
      }
    } else {
      entry.std[r.key] = r.value;
    }
    out.set(id, entry);
  }
  return out;
}

/** Small label above the title, by kind of collection. */
function kindOf(handle: string, isBrand: boolean) {
  if (isBrand) return { eyebrow: "Brand", adj: "" };
  if (/new/.test(handle)) return { eyebrow: "Just in", adj: "new " };
  if (/deal|sale|offer/.test(handle)) return { eyebrow: "Deals", adj: "deal-priced " };
  if (/best|popular|top/.test(handle)) return { eyebrow: "Most popular", adj: "best-selling " };
  return { eyebrow: "Collection", adj: "" };
}
const listBrands = (names: string[]) =>
  names.length <= 1 ? names.join("") : names.length === 2 ? names.join(" & ") : `${names.slice(0, 3).join(", ")}${names.length > 3 ? " & more" : ""}`;

/** sections/collection.liquid */
export default async function ShopCollection({ section, ctx }: SectionProps) {
  const s = section.settings;
  const collection = ctx?.collection;
  if (!collection) return null;
  const colIdNum = parseGid(collection.id, "Collection");
  const [fmt, siteSettings, vm] = await Promise.all([
    getMoneyFormats(),
    getSiteSettings(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  // every collection page needs one H1: the collection's own name
  const Heading = "h1";
  const all = collection.allProducts;
  const prodIds = all.map((p) => parseGid(p.id, "Product")).filter((n): n is number => Boolean(n));
  const [options, specMeta] = await Promise.all([optionValues(prodIds), productSpecMetafields(prodIds)]);
  const items: BrowserItem[] = all.map((p) => ({
    id: p.id,
    url: p.url,
    handle: p.handle,
    title: p.title,
    vendor: p.vendor,
    image: p.image ? { url: p.image.url, width: p.image.width, height: p.image.height } : null,
    images: (p.images ?? []).map((x) => x.url),
    price: p.price,
    compare: p.compareAtPrice,
    available: p.available,
    variantId: p.variant?.available ? p.variant.id : null,
    needsChoice: cardNeedsChoice(p),
    choice: p.choice,
    strengths: cardStrengths(p),
    ...(() => {
      const pid = parseGid(p.id, "Product") ?? 0;
      const opts = options.get(pid) ?? {};
      const rest = Object.fromEntries(Object.entries(opts).filter(([name]) => !isColour(name)));
      const sm = specMeta.get(pid);
      const sp = parseKitSpecsFromMetafields(sm?.custom, sm?.std, p.descriptionHtml);
      return {
        colours: familiesOf(Object.entries(opts).filter(([name]) => isColour(name)).flatMap(([, v]) => v)),
        // the real colour names (Black, Ocean Blue…) also become a chip filter at the top of the sidebar
        options: (() => {
          const colourNames = [...new Set(Object.entries(opts).filter(([name]) => isColour(name)).flatMap(([, v]) => v))];
          return { ...specFilterValues(sp), ...rest, ...(colourNames.length ? { Colour: colourNames } : {}) };
        })(),
        battery: sp.battery,
        watts: sp.watts,
      };
    })(),
    rating: p.rating,
  }));

  // live facts for the header (nothing invented: counts, brands and prices come from the products)
  const brandCounts = new Map<string, number>();
  for (const p of all) if (p.vendor) brandCounts.set(p.vendor, (brandCounts.get(p.vendor) ?? 0) + 1);
  const brands = [...brandCounts.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b);
  const isBrand = brands.length === 1 && brands[0].toLowerCase().replace(/[^a-z]/g, "") === collection.title.toLowerCase().replace(/[^a-z]/g, "");
  const isKits = all.length > 0 && all.filter((p) => /\bkit\b/i.test(p.title)).length >= all.length / 2;
  const noun = isKits ? (all.length === 1 ? "pod kit" : "pod kits") : all.length === 1 ? "product" : "products";
  const prices = all.map((p) => p.price).filter((n) => n > 0);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const batteries = items.map((p) => p.battery).filter((n): n is number => typeof n === "number");
  const kind = kindOf(collection.handle, isBrand);
  const from = minPrice != null ? formatMoney(minPrice, fmt.money).replace(/\.00(?!\d)/, "") : "";
  const autoIntro = all.length
    ? isBrand
      ? `${all.length} ${brands[0]} ${noun}${from ? `, from ${from}` : ""}${batteries.length > 1 ? `. Batteries from ${Math.min(...batteries).toLocaleString("en")} to ${Math.max(...batteries).toLocaleString("en")} mAh` : ""}.`
      : `${all.length} ${kind.adj}${noun} from ${listBrands(brands)}${from ? `, from ${from}` : ""}.`
    : "";
  const facts = [
    all.length ? `${all.length} ${noun}` : "",
    from ? `From ${from}` : "",
    brands.length > 1 ? `${brands.length} brands` : "",
    batteries.length ? `Up to ${Math.max(...batteries).toLocaleString("en")} mAh` : "",
  ].filter(Boolean);
  const logo = isBrand ? ((await getBrandLogos())[collection.handle] ?? "") : "";
  // banner block for this collection (Admin → collection template → Collection → Banners)
  const banner = orderedBlocks(section).find((b) => b.type === "banner" && refHandle(str(b.settings, "collection")) === collection.handle)?.settings ?? {};
  const bannerImg = str(banner, "image");
  const bannerMob = str(banner, "mobile_image") || bannerImg;
  const accent = str(banner, "accent") || "#10b981";
  // short line under the title: model names on brand pages, brands elsewhere (from the products, not invented)
  const models = isBrand
    ? [...new Set(all.map((p) => p.title.replace(new RegExp(`^${brands[0].replace(/[^a-z0-9 ]/gi, "")}\\s*`, "i"), "").replace(/\s*pod\s*(kit|system)s?\s*$/i, "").trim()).filter(Boolean))]
    : [];
  const autoLine = isBrand ? (models.length ? `${models.slice(0, 3).join(", ")}${models.length > 3 ? " & more" : ""}` : "") : brands.length ? `From ${listBrands(brands)}` : "";

  const vmBadge = typeof vm.badge === "string" ? vm.badge.trim() : "";
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const cp = siteSettings.collectionPage;
  const shopAllHero = collection.handle === "all" ? siteSettings.collectionPage?.shopAllHero : undefined;
  // the template's heading / eyebrow / description describe the "all" page; other collections use their own name and live facts
  const isAll = collection.handle === "all";
  const heroEyebrow = vmBadge || (isAll ? str(s, "eyebrow") : kind.eyebrow);
  const heroTitle = shopAllHero?.title?.trim() || (isAll ? str(s, "heading") : "") || (isBrand && isKits ? `${collection.title} Pod Kits` : collection.title);
  const heroSubtitle = vmSubtitle || shopAllHero?.subtitle?.trim() || "";
  const templateDesc = isAll ? str(s, "description") : "";
  // short line under the title: the collection's own meta description, else a plain line built from its name
  const seoDesc = (collection.seo?.description ?? "").replace(/\s+/g, " ").trim();
  const metaLine = seoDesc
    ? seoDesc.length > 170 ? `${seoDesc.slice(0, 167).replace(/\s+\S*$/, "")}…` : seoDesc
    : `Shop ${collection.title.toLowerCase().includes("kit") ? collection.title : `${collection.title} pod kits`} online in the UAE, with cash on delivery to all seven emirates.`;

  return (
    <section className="vp-col">
      <div className="vp-col__inner">
        <nav className="vp-col__crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{collection.title}</span>
        </nav>
        <div className={`vp-col__banner${bannerImg ? " has-image" : ""}`} style={{ ["--col-accent" as string]: accent }}>
          {bannerImg && (
            <picture className="vp-col__banner-pic">
              <source media="(max-width: 767px)" srcSet={`${imageUrl(bannerMob, 480)} 480w, ${imageUrl(bannerMob, 750)} 750w`} sizes="100vw" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(bannerImg, 1800)}
                srcSet={[900, 1400, 1800].map((w) => `${imageUrl(bannerImg, w)} ${w}w`).join(", ")}
                sizes="(min-width: 1440px) 1344px, 100vw"
                alt=""
                width={1800}
                height={400}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
          )}
          <div className="vp-col__banner-copy">
            {logo ? (
              <span className="vp-col__logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(logo, 240)} alt={`${collection.title} logo`} width={96} height={32} />
              </span>
            ) : (
              heroEyebrow && <span className="vp-col__eyebrow">{heroEyebrow}</span>
            )}
            <Heading className="vp-col__title">{heroTitle}</Heading>
            {heroSubtitle || templateDesc || str(banner, "subtitle") ? (
              <p className="vp-col__desc">{heroSubtitle || templateDesc || str(banner, "subtitle")}</p>
            ) : metaLine ? (
              <p className="vp-col__desc">{metaLine}</p>
            ) : collection.descriptionHtml ? (
              <div className="vp-col__desc" dangerouslySetInnerHTML={{ __html: collection.descriptionHtml }} />
            ) : autoLine ? (
              <p className="vp-col__desc">{autoLine}</p>
            ) : null}
            {facts.length > 0 && (
              <ul className="vp-col__facts" aria-label={autoIntro || "At a glance"}>
                {facts.map((x) => <li key={x}>{x}</li>)}
              </ul>
            )}
          </div>
        </div>

        <CollectionBrowser
          products={items}
          labels={{
            addToCart: str(s, "buy_label") || "Add to cart",
            soldOut: str(s, "sold_out_label") || "Sold out",
            emptyHeading: str(s, "empty_heading"),
            emptyText: str(s, "empty_text"),
            reset: str(s, "reset_label"),
            moneyFormat: fmt.money,
            showColour: cp?.filters?.colour === true,
            showBrand: cp?.filters?.brand !== false,
            showPrice: cp?.filters?.price !== false,
            perPage: Number(cp?.itemsPerPage) || 12,
            sortLabels: Object.fromEntries((cp?.sortOptions ?? []).filter((o) => o?.value).map((o) => [o.value, o.label ?? ""])),
          }}
        />
      </div>
    </section>
  );
}

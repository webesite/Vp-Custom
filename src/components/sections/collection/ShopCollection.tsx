import Link from "next/link";
import type { SectionProps } from "../index";
import { bool, str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { FaqItem } from "@/components/ui/FaqItem";
import { parseGid, sql } from "@/lib/db";
import { getCollectionVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { CollectionBrowser, type BrowserItem } from "./CollectionBrowser";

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
  const Heading = (str(s, "heading_tag") || "h1") as "h1" | "h2";
  const all = collection.allProducts;
  const options = await optionValues(all.map((p) => parseGid(p.id, "Product")).filter((n): n is number => Boolean(n)));
  const items: BrowserItem[] = all.map((p) => ({
    id: p.id,
    url: p.url,
    handle: p.handle,
    title: p.title,
    vendor: p.vendor,
    image: p.image ? { url: p.image.url, width: p.image.width, height: p.image.height } : null,
    price: p.price,
    compare: p.compareAtPrice,
    available: p.available,
    variantId: p.variant?.available ? p.variant.id : null,
    needsChoice: [p.metafields["vape.flavors"], p.metafields["vape.nicotine_options"]].some((m) => Array.isArray(m) && m.length > 0),
    ...(() => {
      const opts = options.get(parseGid(p.id, "Product") ?? 0) ?? {};
      const rest = Object.fromEntries(Object.entries(opts).filter(([name]) => !isColour(name)));
      return { colours: familiesOf(Object.entries(opts).filter(([name]) => isColour(name)).flatMap(([, v]) => v)), options: rest };
    })(),
    rating: p.rating,
  }));

  const vmBadge = typeof vm.badge === "string" ? vm.badge.trim() : "";
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const vmFaqs = Array.isArray(vm.faqs)
    ? (vm.faqs as { question?: string; answer?: string }[])
        .filter((f) => f?.question && f.question.trim())
        .map((f) => ({ question: String(f.question), answer: String(f.answer ?? "") }))
    : [];
  const cp = siteSettings.collectionPage;
  const shopAllHero = collection.handle === "all" ? siteSettings.collectionPage?.shopAllHero : undefined;
  const heroEyebrow = vmBadge || str(s, "eyebrow");
  const heroTitle = shopAllHero?.title?.trim() || str(s, "heading") || collection.title;
  const heroSubtitle = vmSubtitle || shopAllHero?.subtitle?.trim() || "";

  return (
    <section className="vp-col">
      <div className="vp-col__inner">
        <nav className="vp-col__crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{collection.title}</span>
        </nav>
        <div className="vp-col__head">
          <div>
            {heroEyebrow && <span className="vp-col__eyebrow">{heroEyebrow}</span>}
            <Heading className="vp-col__title">{heroTitle}</Heading>
            {heroSubtitle ? (
              <p className="vp-col__desc">{heroSubtitle}</p>
            ) : str(s, "description") ? (
              <p className="vp-col__desc">{str(s, "description")}</p>
            ) : collection.descriptionHtml ? (
              <div className="vp-col__desc" dangerouslySetInnerHTML={{ __html: collection.descriptionHtml }} />
            ) : null}
          </div>
          {bool(s, "show_sticker") && (
            <div className="hidden md:flex justify-end items-center mr-8">
              <div className="relative pointer-events-none shop-float">
                <div className="rotate-[12deg] scale-90 relative origin-bottom">
                  <div className="w-20 h-20 bg-gradient-to-br from-brand to-brand-dark rounded-full flex flex-col items-center justify-center border-2 border-white/80 shadow-[0_10px_20px_color-mix(in_srgb,var(--color-brand)_30%,transparent)] text-white font-black leading-none">
                    <span className="text-sm tracking-tighter uppercase font-black">{str(s, "sticker_top")}</span>
                    <span className="text-[7px] uppercase tracking-widest mt-1 opacity-90">{str(s, "sticker_bottom")}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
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

        {vmFaqs.length > 0 && (
          <div className="mt-14 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {vmFaqs.map((faq, idx) => (
                <FaqItem key={idx} question={faq.question} answer={faq.answer} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

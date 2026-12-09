import Link from "next/link";
import type { SectionProps } from "../index";
import { linkUrl, num, str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { getCollectionProducts, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ProductCardMini, ShopSectionHeader } from "./shop/ProductCardMini";
import { ProductTabsClient } from "./ProductTabsClient";

type Specs = { battery: number | null; watts: number | null };

/** Battery (mAh) and top output (W) as written in the kit's title and description. */
export function kitSpecs(p: CardProduct): Specs {
  const text = `${p.title} ${p.descriptionHtml.replace(/<[^>]+>/g, " ")}`;
  const mah = text.match(/(\d[\d,]{2,5})\s?mAh/i);
  const battery = mah ? Number(mah[1].replace(/,/g, "")) : null;
  const ws = [...text.matchAll(/(\d{1,3})\s?W\b/g)].map((m) => Number(m[1])).filter((n) => n >= 5 && n <= 250);
  return { battery: battery && battery >= 200 && battery <= 10000 ? battery : null, watts: ws.length ? Math.max(...ws) : null };
}

const RULES: Record<string, (p: CardProduct, sp: Specs, v: number, t: string) => boolean> = {
  watts_max: (_p, sp, v) => sp.watts !== null && sp.watts <= v,
  watts_min: (_p, sp, v) => sp.watts !== null && sp.watts >= v,
  battery_min: (_p, sp, v) => sp.battery !== null && sp.battery >= v,
  price_max: (p, _sp, v) => p.price <= v,
  price_min: (p, _sp, v) => p.price >= v,
  brand: (p, _sp, _v, t) => p.vendor.trim().toLowerCase() === t.trim().toLowerCase(),
  tag: (p, _sp, _v, t) => p.tags.some((x) => x.toLowerCase() === t.trim().toLowerCase()),
};
const SORTS: Record<string, (a: [CardProduct, Specs], b: [CardProduct, Specs]) => number> = {
  price_asc: (a, b) => a[0].price - b[0].price,
  price_desc: (a, b) => b[0].price - a[0].price,
  battery_desc: (a, b) => (b[1].battery ?? 0) - (a[1].battery ?? 0) || a[0].price - b[0].price,
  watts_desc: (a, b) => (b[1].watts ?? 0) - (a[1].watts ?? 0) || a[0].price - b[0].price,
};

/** "Shop by need": tabs that filter the kits by a real spec (power, battery, price…), one row each. */
export default async function ShopByNeed({ section }: SectionProps) {
  const s = section.settings;
  const limit = Math.min(12, Math.max(2, num(s, "products_limit", 4)));
  const [fmt, all] = await Promise.all([getMoneyFormats(), getCollectionProducts("all", 250)]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const addLabel = str(s, "add_to_cart_label", "Add to cart");
  const kits = all.products.map((p) => [p, kitSpecs(p)] as [CardProduct, Specs]);
  const mahLabel = str(s, "battery_label", "mAh");

  const tabs = orderedBlocks(section)
    .filter((b) => b.type === "need")
    .map((b) => {
      const bs = b.settings;
      const rule = RULES[str(bs, "rule", "price_max")] ?? RULES.price_max;
      const value = num(bs, "value", 0);
      const text = str(bs, "text");
      const list = kits.filter(([p, sp]) => p.variant?.available !== false && rule(p, sp, value, text)).sort(SORTS[str(bs, "sort", "price_asc")] ?? SORTS.price_asc);
      return { b, list, total: list.length };
    })
    .filter((t) => t.list.length > 0)
    .map(({ b, list, total }) => {
      const bs = b.settings;
      const more = linkUrl(str(bs, "link"), "") || linkUrl(str(s, "view_all_url"), "/collections/all") || "/collections/all";
      return {
        id: `${section.id}-${b.id}`,
        label: str(bs, "label") || "Kits",
        panel: (
          <>
            {str(bs, "hint") && (
              <p className="vp-need__hint">
                <span>{str(bs, "hint")}</span>
                <b>{str(s, "count_label", "{n} kits").replace("{n}", String(total))}</b>
              </p>
            )}
            <div className="vp-grid vp-need__grid">
              {list.slice(0, limit).map(([p, sp]) => (
                <div key={p.id} className={`vp-need__item${p.compareAtPrice > p.price ? " has-badge" : ""}`}>
                  {sp.battery && <span className="vp-need__spec">{sp.battery.toLocaleString("en-US")} {mahLabel}</span>}
                  <ProductCardMini product={p} money={money} addLabel={addLabel} />
                </div>
              ))}
            </div>
            <div className="vp-tabs__more">
              <Link href={more} className="vp-btn vp-btn--outline">
                {str(s, "view_all_label", "View all pod kits")}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
              </Link>
            </div>
          </>
        ),
      };
    });

  if (!tabs.length) return null;
  return (
    <section className="vp-shop vp-need">
      <div className="vp-shop__inner">
        <ShopSectionHeader eyebrow={str(s, "eyebrow")} heading={str(s, "heading")} subheading={str(s, "subheading")} />
        <ProductTabsClient tabs={tabs} />
      </div>
    </section>
  );
}

import Link from "next/link";
import type { SectionProps } from "../index";
import { num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ProductCardMini, ShopSectionHeader } from "./shop/ProductCardMini";
import { ProductTabsClient } from "./ProductTabsClient";

const MAX_TABS = 5;

/** Tabbed product grid: one tab per collection (shop-style home section). */
export default async function ProductTabs({ section }: SectionProps) {
  const s = section.settings;
  const limit = num(s, "products_limit", 8);
  const handles = Array.from({ length: MAX_TABS }, (_, i) => ({ i: i + 1, handle: refHandle(str(s, `tab_${i + 1}_collection`)) })).filter((t) => t.handle);
  const [fmt, results] = await Promise.all([getMoneyFormats(), Promise.all(handles.map((t) => getCollectionProducts(t.handle, limit)))]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const addLabel = str(s, "add_to_cart_label", "Add to cart");
  const viewAll = str(s, "view_all_label", "View all");

  const tabs = handles
    .map((t, k) => ({ ...t, ...results[k] }))
    .filter((t) => t.collection && t.products.length)
    .map((t) => ({
      id: `${section.id}-${t.i}`,
      label: str(s, `tab_${t.i}_label`) || t.collection!.title,
      panel: (
        <>
          <div className="vp-grid">
            {t.products.slice(0, limit).map((p, i) => (
              <ProductCardMini key={p.id} product={p} money={money} addLabel={addLabel} index={i} />
            ))}
          </div>
          <div className="vp-tabs__more">
            <Link href={t.collection!.url} className="vp-btn vp-btn--outline">
              {/* "View all JUUL 2"; a tab already labelled "All" just reads "View all" */}
              {(() => {
                const label = str(s, `tab_${t.i}_label`) || t.collection!.title;
                return label.trim().toLowerCase() === "all" ? viewAll : `${viewAll} ${label}`;
              })()}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </Link>
          </div>
        </>
      ),
    }));

  if (!tabs.length) return null;
  return (
    <section className="vp-shop vp-shop--white">
      <div className="vp-shop__inner">
        <ShopSectionHeader eyebrow={str(s, "eyebrow")} heading={str(s, "heading")} subheading={str(s, "subheading")} />
        <ProductTabsClient tabs={tabs.map(({ id, label, panel }) => ({ id, label, panel }))} />
      </div>
    </section>
  );
}

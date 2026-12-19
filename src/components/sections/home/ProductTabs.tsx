import type { SectionProps } from "../index";
import { num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ProductCardMini, ShopSectionHeader } from "./shop/ProductCardMini";
import { ProductTabsClient } from "./ProductTabsClient";
import { LoadMore } from "@/components/ui/LoadMore";

const MAX_TABS = 5;

/** Tabbed product grid: one tab per collection (shop-style home section). */
export default async function ProductTabs({ section }: SectionProps) {
  const s = section.settings;
  const limit = num(s, "products_limit", 8);
  const handles = Array.from({ length: MAX_TABS }, (_, i) => ({ i: i + 1, handle: refHandle(str(s, `tab_${i + 1}_collection`)) })).filter((t) => t.handle);
  const [fmt, results] = await Promise.all([getMoneyFormats(), Promise.all(handles.map((t) => getCollectionProducts(t.handle, Math.max(limit, 24))))]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const addLabel = str(s, "add_to_cart_label", "Add to cart");
  const more = str(s, "load_more_label", "Load more");

  const tabs = handles
    .map((t, k) => ({ ...t, ...results[k] }))
    .filter((t) => t.collection && t.products.length)
    .map((t) => ({
      id: `${section.id}-${t.i}`,
      label: str(s, `tab_${t.i}_label`) || t.collection!.title,
      panel: (
        <>
          <LoadMore
            className="vp-grid"
            rows={1}
            min={4}
            label={more}
            items={t.products.slice(0, Math.max(limit, 24)).map((p, i) => (
              <ProductCardMini key={p.id} product={p} money={money} addLabel={addLabel} index={i} />
            ))}
          />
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

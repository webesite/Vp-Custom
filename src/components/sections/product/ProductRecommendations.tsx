import Link from "next/link";
import type { SectionProps } from "../index";
import { str, bool } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { productRefHandles } from "@/lib/data/product";
import { ScrollSlider } from "@/components/ui/ScrollSlider";
import { ProductCard, fromCardProduct } from "@/components/product/ProductCard";

/** How many products the slider holds at most. */
const MAX = 12;

const arrow = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * "You may also like": the product's related products (admin → product → Related Products),
 * else other products from its first collection. Shown as a slider, same cards as Best Sellers.
 */
export default async function ProductRecommendations({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const fmt = await getMoneyFormats();
  const money = (n: number) => formatMoney(n, fmt.money);
  const relatedHandles = productRefHandles(product?.metafields["custom.related_products"]);
  const legacyHandles = productRefHandles(product?.metafields["custom.product_recommendations"]);
  let recs: CardProduct[] = await getProductsByHandles(relatedHandles.length ? relatedHandles : legacyHandles);
  if (!recs.length && bool(s, "enable_collection_fallback") && product?.firstCollection) {
    recs = (await getCollectionProducts(product.firstCollection.handle, MAX + 1)).products;
  }
  // in-stock first, then keep the original order
  const list = recs
    .filter((r) => r.id !== product?.id)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => Number(b.r.available) - Number(a.r.available) || a.i - b.i)
    .map((x) => x.r)
    .slice(0, MAX);
  if (!list.length) return null;

  const viewAll = product?.firstCollection?.url;
  return (
    <section className="vp-bs vp-recs">
      <div className="vp-bs__inner">
        <div className="vp-bs__head">
          <div>
            <h2 className="vp-bs__title">{str(s, "heading") || "You may also like"}</h2>
          </div>
          {viewAll && (
            <Link href={viewAll} className="vp-bs__all">
              View all
              {arrow("M5 12h14M12 5l7 7-7 7")}
            </Link>
          )}
        </div>
        <ScrollSlider
          rootClassName="vp-bsx__slider"
          trackClassName="vp-bsx__track"
          trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          step={340}
          prevButton={<button type="button" data-slider-prev aria-label="Previous products" className="vp-bsx__nav vp-bsx__nav--prev">{arrow("m15 18-6-6 6-6")}</button>}
          nextButton={<button type="button" data-slider-next aria-label="Next products" className="vp-bsx__nav vp-bsx__nav--next">{arrow("m9 18 6-6-6-6")}</button>}
        >
          {list.map((p, i) => (
            <ProductCard
              key={p.id}
              p={fromCardProduct(p, true)}
              money={money}
              index={i}
              chooseLabel={p.variant?.available ? str(s, "buy_label") || "Choose options" : "View product"}
              soldOutLabel={str(s, "sold_out_label") || "Sold out"}
            />
          ))}
        </ScrollSlider>
      </div>
    </section>
  );
}

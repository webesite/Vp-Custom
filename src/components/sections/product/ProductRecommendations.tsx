import Link from "next/link";
import type { SectionProps } from "../index";
import { str, bool } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { productRefHandles } from "@/lib/data/product";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { ShopImage } from "@/components/ui/ShopImage";
import { ScrollSlider } from "@/components/ui/ScrollSlider";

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
          rootClassName="vp-bs__slider"
          trackClassName="vp-bs__track"
          trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          step={340}
          prevButton={<button type="button" data-slider-prev aria-label="Previous products" className="vp-bs__nav vp-bs__nav--prev">{arrow("m15 18-6-6 6-6")}</button>}
          nextButton={<button type="button" data-slider-next aria-label="Next products" className="vp-bs__nav vp-bs__nav--next">{arrow("m9 18 6-6-6-6")}</button>}
        >
          {list.map((p) => {
            const hasCompare = p.compareAtPrice > p.price;
            const pct = hasCompare ? Math.round(((p.compareAtPrice - p.price) * 100) / p.compareAtPrice) : 0;
            return (
              <article key={p.id} className="vp-bs-card">
                <div className="vp-bs-card__media">
                  <div className="vp-bs-card__tags">
                    {hasCompare && <span className="vp-bs-card__sale">-{pct}%</span>}
                    {!p.available && <span className="vp-bs-card__stock">{str(s, "sold_out_label") || "Sold out"}</span>}
                  </div>
                  <WishlistButton handle={p.handle} className="vp-bs-card__wish">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
                  </WishlistButton>
                  <Link href={p.url} className="vp-bs-card__img" tabIndex={-1} aria-hidden="true">
                    {p.image && <ShopImage src={p.image.url} width={600} alt="" sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 340px" imgWidth={p.image.width} imgHeight={p.image.height} />}
                  </Link>
                </div>
                <div className="vp-bs-card__body">
                  {p.vendor && <span className="vp-bs-card__vendor">{p.vendor}</span>}
                  <h3 className="vp-bs-card__title">
                    <Link href={p.url}>{p.title}</Link>
                  </h3>
                  <div className="vp-bs-card__price">
                    <span className="vp-bs-card__now">{money(p.price)}</span>
                    {hasCompare && <span className="vp-bs-card__was">{money(p.compareAtPrice)}</span>}
                  </div>
                  {/* products with options go to their page, so the customer picks the right one */}
                  <Link href={p.url} className="vp-bs-card__add">
                    {p.available ? str(s, "buy_label") || "Choose options" : "View product"}
                  </Link>
                </div>
              </article>
            );
          })}
        </ScrollSlider>
      </div>
    </section>
  );
}

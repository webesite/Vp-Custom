import Link from "next/link";
import type { SectionProps } from "../index";
import { linkUrl, list, num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { formatMoney } from "@/lib/money-format";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";
import { ShopImage } from "@/components/ui/ShopImage";
import { ScrollSlider } from "@/components/ui/ScrollSlider";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { BestSellerBuy } from "./BestSellerBuy";

/** `product_list` setting, falling back to `collection.products`. */
export async function resolveProducts(s: SectionProps["section"]["settings"]) {
  const handles = list(s, "product_list");
  let products: CardProduct[] = [];
  let collectionUrl = "";
  let collectionTitle = "";
  if (handles.length) products = await getProductsByHandles(handles);
  const ch = refHandle(str(s, "collection"));
  if (ch) {
    const r = await getCollectionProducts(ch, Math.max(num(s, "products_limit", 8), 8));
    collectionUrl = r.collection?.url ?? "";
    collectionTitle = r.collection?.title ?? "";
    if (!handles.length) products = r.products;
  }
  return { products, collectionUrl, collectionTitle };
}

const BagIcon = ({ className }: { className: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
);

/** sections/best-sellers.liquid */
export default async function BestSellers({ section }: SectionProps) {
  const s = section.settings;
  const [{ products: fallbackProducts, collectionUrl, collectionTitle }, fmt, homeSec, site] = await Promise.all([
    resolveProducts(s),
    getMoneyFormats(),
    findHomeSection(["bestSelling", "mostPopular"]),
    getSiteSettings().catch(() => null),
  ]);
  const secProducts = await resolveHomeSectionProducts(homeSec);
  const products = secProducts.length ? secProducts : fallbackProducts;
  const eyebrow = homeSec?.fields.badge_text?.trim() || str(s, "eyebrow");
  const heading = homeSec?.fields.title?.trim() || str(s, "heading");
  const subtitle = homeSec?.fields.subtitle?.trim() || str(s, "subtitle");
  void site;
  const money = (n: number) => formatMoney(n, fmt.money);
  const limit = num(s, "products_limit", 8);
  const lowStock = num(s, "low_stock_threshold", 0);
  const viewAll = collectionUrl || "/collections/all";
  const shown = products.slice(0, limit);

  const arrow = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  const badge = str(s, "card_badge") || "Best Seller";
  const allLabel = collectionTitle ? `View All ${collectionTitle}` : str(s, "view_all_label") || "View all";
  const addLabel = (str(s, "add_to_cart_label") || "Add to cart").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <section className="vp-bsx">
      <div className="vp-bsx__inner">
        <header className="vp-bsx__head">
          {eyebrow && <span className="vp-bsx__eyebrow">{eyebrow}</span>}
          <h2 className="vp-bsx__title">{heading}</h2>
          <span className="vp-bsx__bar" aria-hidden="true" />
          {subtitle && <p className="vp-bsx__sub" dangerouslySetInnerHTML={{ __html: subtitle }} />}
        </header>

        {shown.length > 0 ? (
          <ScrollSlider
            rootClassName="vp-bsx__slider"
            rootProps={{ "data-best-sellers": `best-sellers-${section.id}` }}
            trackClassName="vp-bsx__track"
            trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            step={340}
            prevButton={<button type="button" data-slider-prev aria-label="Previous products" className="vp-bsx__nav vp-bsx__nav--prev">{arrow("m15 18-6-6 6-6")}</button>}
            nextButton={<button type="button" data-slider-next aria-label="Next products" className="vp-bsx__nav vp-bsx__nav--next">{arrow("m9 18 6-6-6-6")}</button>}
          >
            {shown.map((product, i) => {
              const v = product.variant;
              const hasCompare = product.compareAtPrice > product.price;
              const saveAmt = hasCompare ? product.compareAtPrice - product.price : 0;
              const lowLeft = lowStock > 0 && v?.quantity != null && v.quantity > 0 && v.quantity <= lowStock ? v.quantity : 0;
              const r = product.rating;
              return (
                <article key={product.id} className={`vp-bsx-card vp-bsx-card--t${i % 4}`}>
                  <div className="vp-bsx-card__media">
                    <span className={`vp-bsx-card__badge${i === 0 ? " is-top" : ""}`}>
                      {i === 0 ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" /></svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" /></svg>
                      )}
                      #{i + 1} {badge}
                    </span>
                    <WishlistButton handle={product.handle} className="vp-bsx-card__wish">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>
                    </WishlistButton>
                    <Link href={product.url} className="vp-bsx-card__img" tabIndex={-1} aria-hidden="true">
                      <span className="vp-bsx-card__halo" />
                      {product.image ? (
                        <ShopImage src={product.image.url} width={600} alt="" sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 340px" imgWidth={product.image.width} imgHeight={product.image.height} />
                      ) : (
                        <PlaceholderSvg name="product-1" className="w-full h-full" />
                      )}
                    </Link>
                  </div>

                  <div className="vp-bsx-card__body">
                    {product.vendor && <span className="vp-bsx-card__vendor">{product.vendor}</span>}
                    <h3 className="vp-bsx-card__title">
                      <Link href={product.url}>{product.title}</Link>
                    </h3>
                    {r && r.count > 0 && (
                      <div className="vp-bsx-card__rating" aria-label={`Rated ${r.avg.toFixed(1)} out of 5 from ${r.count} reviews`}>
                        <span className="vp-bsx-card__stars" style={{ ["--r" as string]: `${(r.avg / 5) * 100}%` }} aria-hidden="true">★★★★★</span>
                        <b>{r.avg.toFixed(1)}</b>
                        <span>({r.count} {r.count === 1 ? "review" : "reviews"})</span>
                      </div>
                    )}
                    {!v?.available ? (
                      <p className="vp-bsx-card__status is-out">Sold out</p>
                    ) : lowLeft ? (
                      <p className="vp-bsx-card__status is-low">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2 3 0-3 .5-5.5 1-8.5Z" /></svg>
                        Only {lowLeft} left
                      </p>
                    ) : (
                      <p className="vp-bsx-card__status is-in">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                        In stock
                      </p>
                    )}
                    <div className="vp-bsx-card__price">
                      <span className="vp-bsx-card__now">{money(product.price)}</span>
                      {hasCompare && <span className="vp-bsx-card__was">{money(product.compareAtPrice)}</span>}
                      {hasCompare && <span className="vp-bsx-card__save">Save {money(saveAmt)}</span>}
                    </div>
                    {v?.available ? (
                      <BestSellerBuy variantId={v.id} title={product.title} label={addLabel} max={v.quantity} />
                    ) : (
                      <span className="vp-bsx__add is-disabled">Sold out</span>
                    )}
                    <p className="vp-bsx-card__ship">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" /></svg>
                      Same-day delivery in Dubai
                    </p>
                  </div>
                </article>
              );
            })}
          </ScrollSlider>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 py-16 px-6 text-center">
            <p className="text-sm font-medium text-zinc-500">Select a collection or products in the theme editor to display them here.</p>
          </div>
        )}

        {shown.length > 0 && (
          <div className="vp-bsx__foot">
            <Link href={linkUrl(viewAll)} className="vp-bsx__all">
              {allLabel}
              {arrow("M5 12h14M12 5l7 7-7 7")}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

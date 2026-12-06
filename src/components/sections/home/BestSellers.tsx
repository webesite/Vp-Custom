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
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";

/** `product_list` setting, falling back to `collection.products`. */
export async function resolveProducts(s: SectionProps["section"]["settings"]) {
  const handles = list(s, "product_list");
  let products: CardProduct[] = [];
  let collectionUrl = "";
  if (handles.length) products = await getProductsByHandles(handles);
  const ch = refHandle(str(s, "collection"));
  if (ch) {
    const r = await getCollectionProducts(ch, Math.max(num(s, "products_limit", 8), 8));
    collectionUrl = r.collection?.url ?? "";
    if (!handles.length) products = r.products;
  }
  return { products, collectionUrl };
}

const BagIcon = ({ className }: { className: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
);

/** sections/best-sellers.liquid */
export default async function BestSellers({ section }: SectionProps) {
  const s = section.settings;
  const [{ products: fallbackProducts, collectionUrl }, fmt, homeSec, site] = await Promise.all([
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
  return (
    <section className="vp-bs">
      <div className="vp-bs__inner">
        <div className="vp-bs__head">
          <div>
            {eyebrow && <span className="vp-bs__eyebrow">{eyebrow}</span>}
            <h2 className="vp-bs__title">{heading}</h2>
            {subtitle && <p className="vp-bs__sub" dangerouslySetInnerHTML={{ __html: subtitle }} />}
          </div>
          <Link href={linkUrl(viewAll)} className="vp-bs__all">
            {str(s, "view_all_label")}
            {arrow("M5 12h14M12 5l7 7-7 7")}
          </Link>
        </div>

        {shown.length > 0 ? (
          <ScrollSlider
            rootClassName="vp-bs__slider"
            rootProps={{ "data-best-sellers": `best-sellers-${section.id}` }}
            trackClassName="vp-bs__track"
            trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            step={340}
            prevButton={<button type="button" data-slider-prev aria-label="Previous products" className="vp-bs__nav vp-bs__nav--prev">{arrow("m15 18-6-6 6-6")}</button>}
            nextButton={<button type="button" data-slider-next aria-label="Next products" className="vp-bs__nav vp-bs__nav--next">{arrow("m9 18 6-6-6-6")}</button>}
          >
            {shown.map((product, i) => {
              const v = product.variant;
              const hasCompare = product.compareAtPrice > product.price;
              const pct = hasCompare ? Math.round(((product.compareAtPrice - product.price) * 100) / product.compareAtPrice) : 0;
              const showStock = lowStock > 0 && v?.quantity != null && v.quantity > 0 && v.quantity <= lowStock;
              const lines = v?.available ? [{ merchandiseId: v.id, quantity: 1 }] : [];
              const badge = str(s, "card_badge");
              return (
                <article key={product.id} className="vp-bs-card">
                  <div className="vp-bs-card__media">
                    <div className="vp-bs-card__tags">
                      {badge && <span className="vp-bs-card__rank">#{i + 1} {badge}</span>}
                      {hasCompare && <span className="vp-bs-card__sale">-{pct}%</span>}
                      {showStock && <span className="vp-bs-card__stock">Only {v!.quantity} left</span>}
                    </div>
                    <WishlistButton handle={product.handle} className="vp-bs-card__wish">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
                    </WishlistButton>
                    <Link href={product.url} className="vp-bs-card__img" tabIndex={-1} aria-hidden="true">
                      {product.image ? (
                        <ShopImage src={product.image.url} width={600} alt="" sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 340px" imgWidth={product.image.width} imgHeight={product.image.height} />
                      ) : (
                        <PlaceholderSvg name="product-1" className="w-full h-full" />
                      )}
                    </Link>
                  </div>

                  <div className="vp-bs-card__body">
                    {product.vendor && <span className="vp-bs-card__vendor">{product.vendor}</span>}
                    <h3 className="vp-bs-card__title">
                      <Link href={product.url}>{product.title}</Link>
                    </h3>
                    <div className="vp-bs-card__price">
                      <span className="vp-bs-card__now">{money(product.price)}</span>
                      {hasCompare && <span className="vp-bs-card__was">{money(product.compareAtPrice)}</span>}
                    </div>
                    {v?.available ? (
                      <AddToCartButton lines={lines} ariaLabel={`Add ${product.title} to cart`} className="vp-bs-card__add">
                        <BagIcon className="vp-bs-card__bag" />
                        {str(s, "add_to_cart_label") || "Add to cart"}
                      </AddToCartButton>
                    ) : (
                      <span className="vp-bs-card__add is-disabled">Sold out</span>
                    )}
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
      </div>
    </section>
  );
}

import Link from "next/link";
import type { SectionProps } from "../index";
import { linkUrl, list, num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { formatMoney } from "@/lib/money-format";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";
import { ScrollSlider } from "@/components/ui/ScrollSlider";
import { ProductCard, fromCardProduct } from "@/components/product/ProductCard";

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
              return (
                <ProductCard key={product.id} p={fromCardProduct(product)} money={money} index={i} badge={{ label: `#${i + 1} ${badge}`, kind: i === 0 ? "top" : "plain", icon: i === 0 ? "trophy" : "star" }} lowStock={lowStock} addLabel={addLabel} />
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

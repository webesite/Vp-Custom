import type { SectionProps } from "../index";
import { list, num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { formatMoney } from "@/lib/money-format";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";
import { LoadMore } from "@/components/ui/LoadMore";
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
  const [{ products: fallbackProducts }, fmt, homeSec, site] = await Promise.all([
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
  // first row shows, "Load more" opens the rest in place
  const shown = products.slice(0, Math.max(limit, 24));

  const badge = str(s, "card_badge") || "Best Seller";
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
          <LoadMore
            className="vp-bsx__grid"
            rows={1}
            min={4}
            label={str(s, "load_more_label") || "Load more"}
            items={shown.map((product, i) => {
              return (
                <ProductCard key={product.id} p={fromCardProduct(product)} money={money} index={i} badge={{ label: `#${i + 1} ${badge}`, kind: i === 0 ? "top" : "plain", icon: i === 0 ? "trophy" : "star" }} lowStock={lowStock} addLabel={addLabel} />
              );
            })}
          />
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 py-16 px-6 text-center">
            <p className="text-sm font-medium text-zinc-500">Select a collection or products in the theme editor to display them here.</p>
          </div>
        )}

      </div>
    </section>
  );
}

import Link from "next/link";
import type { SectionProps } from "../index";
import { linkUrl, list, num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts, getProductsByHandles, truncateWords, type CardProduct } from "@/lib/data/products";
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

  return (
    <section className="py-12 sm:py-16 lg:py-24 border-y bg-zinc-50 border-zinc-200/80">
      <div className="max-w-7xl mx-auto px-6 text-left">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-12">
          <div className="space-y-3 text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{eyebrow}</span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{heading}</h2>
            {subtitle && (
              <p className="text-sm sm:text-base font-light leading-relaxed text-zinc-500 max-w-2xl mx-auto md:mx-0" dangerouslySetInnerHTML={{ __html: subtitle }} />
            )}
          </div>
          <Link href={linkUrl(viewAll)} className="text-center text-xs uppercase tracking-widest font-black py-3 px-6 rounded-full border transition-all duration-350 cursor-pointer border-zinc-300 hover:border-brand hover:bg-brand hover:text-white whitespace-nowrap">
            {str(s, "view_all_label")}
          </Link>
        </div>

        {shown.length > 0 ? (
          <ScrollSlider
            rootClassName="relative w-full overflow-hidden py-4 group/slider"
            rootProps={{ "data-best-sellers": `best-sellers-${section.id}` }}
            trackClassName="best-sellers-track flex gap-2 sm:gap-4 w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide pt-8 pb-10 px-4 sm:px-8"
            trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            prevButton={(
              <button type="button" data-slider-prev aria-label="Previous" className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
              </button>
            )}
            nextButton={(
              <button type="button" data-slider-next aria-label="Next" className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
              </button>
            )}
          >
            {shown.map((product) => {
              const v = product.variant;
              const hasCompare = product.compareAtPrice > product.price;
              const pct = hasCompare ? Math.round(((product.compareAtPrice - product.price) * 100) / product.compareAtPrice) : 0;
              const showStock = lowStock > 0 && v?.quantity != null && v.quantity > 0 && v.quantity <= lowStock;
              const lines = v?.available ? [{ merchandiseId: v.id, quantity: 1 }] : [];
              return (
                <div key={product.id} className="group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 hover:-translate-y-1.5 snap-center best-sellers-card bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
                  <div className="w-full h-56 sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                    {hasCompare && (
                      <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-md bg-success">-{pct}% OFF</span>
                    )}
                    {showStock && (
                      <span className={`best-sellers-stock absolute ${hasCompare ? "top-12" : "top-3"} left-3 z-10 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border`}>Only {v!.quantity} left!</span>
                    )}
                    <WishlistButton handle={product.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-1.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
                    </WishlistButton>
                    <Link href={product.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                      {product.image ? (
                        <ShopImage src={product.image.url} width={600} alt={product.title} className="object-contain w-full h-full drop-shadow-xl" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" imgWidth={product.image.width} imgHeight={product.image.height} />
                      ) : (
                        <PlaceholderSvg name="product-1" className="object-contain w-full h-full" />
                      )}
                    </Link>
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 pointer-events-none">
                      <Link href={product.url} aria-label={`View ${product.title}`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
                      </Link>
                      {v?.available && (
                        <AddToCartButton lines={lines} ariaLabel={`Add ${product.title} to cart`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer">
                          <BagIcon className="w-4 h-4" />
                        </AddToCartButton>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 text-left flex-1">
                    {str(s, "card_badge") && <span className="text-[9px] font-black uppercase tracking-widest text-success">🔥 {str(s, "card_badge")}</span>}
                    <h3 className="text-sm sm:text-base font-black leading-snug transition-colors text-zinc-950">
                      <Link href={product.url} className="hover:text-success cursor-pointer">{product.title}</Link>
                    </h3>
                    {product.description && <p className="text-[11px] font-light leading-relaxed line-clamp-2 text-zinc-500">{truncateWords(product.description, 16)}</p>}
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-zinc-100">
                    <div className="flex items-end flex-wrap gap-x-2 gap-y-1">
                      <span className="text-lg font-black text-zinc-950">{money(product.price)}</span>
                      {hasCompare && (
                        <>
                          <span className="text-xs line-through text-zinc-400">{money(product.compareAtPrice)}</span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-success/10 text-success">Save {money(product.compareAtPrice - product.price)}</span>
                        </>
                      )}
                    </div>
                    {v?.available ? (
                      <AddToCartButton lines={lines} className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10">
                        <BagIcon className="w-3.5 h-3.5" />
                        {str(s, "add_to_cart_label")}
                      </AddToCartButton>
                    ) : (
                      <span className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full bg-zinc-100 text-zinc-400 cursor-not-allowed">Sold out</span>
                    )}
                  </div>
                </div>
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

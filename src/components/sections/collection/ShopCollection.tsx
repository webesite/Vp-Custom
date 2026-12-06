import Link from "next/link";
import type { SectionProps } from "../index";
import { bool, num, str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { handleize, paginate } from "@/lib/data/collection";
import { truncateWords } from "@/lib/data/products";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CardRating } from "@/components/product/CardRating";
import { CartIcon, CardImage, EyeIcon, HeartIcon } from "@/components/product/CardIcons";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { defaultPaginationHtml } from "@/components/ui/DefaultPagination";
import { FaqItem } from "@/components/ui/FaqItem";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { ShopCollectionClient } from "./ShopCollectionClient";

const VER_TAB = "shop-ver-tab whitespace-nowrap text-[10px] uppercase tracking-widest font-bold px-4 py-2.5 rounded-full border transition-all duration-300 cursor-pointer bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50";
const CAT_TAB = "shop-cat-tab whitespace-nowrap text-[10px] uppercase tracking-widest font-bold px-5 py-2.5 rounded-full border transition-all duration-300 cursor-pointer bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50";
const active = (c: string) => c.replace(/^(\S+) /, "$1 is-active ");

/** Liquid: product title + tags, downcased, contains "juul2"/"juul 2" → juul2 */
const versionOf = (title: string, tags: string[]) => {
  const src = `${title} ${tags.join(" ")}`.toLowerCase();
  return src.includes("juul2") || src.includes("juul 2") ? "juul2" : "juul1";
};

/** sections/collection.liquid */
export default async function ShopCollection({ section, ctx }: SectionProps) {
  const s = section.settings;
  const collection = ctx?.collection;
  if (!collection) return null;
  const colIdNum = parseGid(collection.id, "Collection");
  const [fmt, siteSettings, vm] = await Promise.all([
    getMoneyFormats(),
    getSiteSettings(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const Heading = (str(s, "heading_tag") || "h1") as "h1" | "h2";
  const adminPerPage = Number(siteSettings.collectionPage?.itemsPerPage || 0);
  const perPage = Number.isFinite(adminPerPage) && adminPerPage > 0 ? adminPerPage : num(s, "products_per_page", 24);
  const pg = paginate(collection.allProducts, ctx?.page ?? 1, perPage);
  const count = collection.productsCount;

  const vmBadge = typeof vm.badge === "string" ? vm.badge.trim() : "";
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const vmFaqs = Array.isArray(vm.faqs)
    ? (vm.faqs as { question?: string; answer?: string }[])
        .filter((f) => f?.question && f.question.trim())
        .map((f) => ({ question: String(f.question), answer: String(f.answer ?? "") }))
    : [];
  const shopAllHero = collection.handle === "all" ? siteSettings.collectionPage?.shopAllHero : undefined;
  const heroEyebrow = vmBadge || str(s, "eyebrow");
  const heroTitle = shopAllHero?.title?.trim() || str(s, "heading") || collection.title;
  const heroSubtitle = vmSubtitle || shopAllHero?.subtitle?.trim() || "";

  return (
    <section className="pt-32 pb-20 bg-zinc-50 text-zinc-900 text-left" data-shop-collection data-predictive-url="/search/suggest">
      <ShopCollectionClient />
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-12 flex flex-col md:flex-row justify-between items-center md:items-end gap-6 relative z-10">
          <div className="text-center md:text-left">
            {heroEyebrow && <span className="text-xs font-bold uppercase tracking-widest text-brand">{heroEyebrow}</span>}
            <Heading className="text-4xl sm:text-6xl font-extrabold tracking-tight mt-2 text-zinc-950">{heroTitle}</Heading>
            {heroSubtitle ? (
              <p className="text-sm sm:text-base mt-2 max-w-xl text-zinc-500">{heroSubtitle}</p>
            ) : str(s, "description") ? (
              <p className="text-sm sm:text-base mt-2 max-w-xl text-zinc-500">{str(s, "description")}</p>
            ) : collection.descriptionHtml ? (
              <div className="text-sm sm:text-base mt-2 max-w-xl text-zinc-500" dangerouslySetInnerHTML={{ __html: collection.descriptionHtml }} />
            ) : null}
          </div>
          {bool(s, "show_sticker") && (
            <div className="hidden md:flex justify-end items-center mr-8">
              <div className="relative pointer-events-none shop-float">
                <div className="rotate-[12deg] scale-90 relative origin-bottom">
                  <div className="w-20 h-20 bg-gradient-to-br from-brand to-brand-dark rounded-full flex flex-col items-center justify-center border-2 border-white/80 shadow-[0_10px_20px_color-mix(in_srgb,var(--color-brand)_30%,transparent)] text-white font-black leading-none">
                    <span className="text-sm tracking-tighter uppercase font-black">{str(s, "sticker_top")}</span>
                    <span className="text-[7px] uppercase tracking-widest mt-1 opacity-90">{str(s, "sticker_bottom")}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white shadow-sm py-6 px-5 sm:p-6 mb-12 flex flex-col gap-6 transition-all duration-300">
          <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
            <form action="/search" method="get" role="search" className="relative flex-1" data-shop-search-form>
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
              <input
                type="search"
                name="q"
                autoComplete="off"
                data-shop-search
                placeholder={str(s, "search_placeholder")}
                aria-label={str(s, "search_placeholder")}
                role="combobox"
                aria-expanded="false"
                aria-haspopup="listbox"
                aria-controls={`shop-suggest-${section.id}`}
                className="w-full pl-11 pr-4 py-3 rounded-full text-xs font-bold transition-all border outline-none bg-zinc-50 hover:bg-zinc-100/50 focus:bg-white border-zinc-200 text-zinc-900 focus:border-brand"
              />
              <input type="hidden" name="type" value="product" />
              <div id={`shop-suggest-${section.id}`} data-shop-suggest className="hidden absolute top-full left-0 right-0 mt-2 z-30 rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden"></div>
            </form>

            {/* JUUL 1 / JUUL 2 filter: hidden when both labels are empty */}
            {(str(s, "juul1_label") || str(s, "juul2_label")) && (
            <div className="relative min-w-0">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide" role="group" aria-label={str(s, "generation_label")}>
                <span className="text-[10px] uppercase font-bold tracking-wider mr-2 hidden sm:inline text-zinc-400">{str(s, "generation_label")}:</span>
                <button type="button" data-shop-version="all" className={active(VER_TAB)}>{str(s, "all_generations_label")}</button>
                <button type="button" data-shop-version="juul1" className={VER_TAB}>{str(s, "juul1_label")}</button>
                <button type="button" data-shop-version="juul2" className={VER_TAB}>{str(s, "juul2_label")}</button>
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden" aria-hidden="true"></div>
            </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-dashed border-zinc-200">
            <div className="relative min-w-0">
              <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide" role="group" aria-label={str(s, "all_products_label")}>
                <button type="button" data-shop-category="all" className={active(CAT_TAB)}>{str(s, "all_products_label")}</button>
                {collection.allTypes.map((type) => (
                  <button key={type} type="button" data-shop-category={handleize(type)} className={CAT_TAB}>{type}</button>
                ))}
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden" aria-hidden="true"></div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 whitespace-nowrap">
              {str(s, "showing_label")} <span data-shop-count>{count}</span> {count === 1 ? str(s, "product_label") : str(s, "products_label")}
            </span>
          </div>
        </div>

        {pg.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-shop-grid>
              {pg.items.map((product) => {
                const version = versionOf(product.title, product.tags);
                const lines = product.variant ? [{ merchandiseId: product.variant.id, quantity: 1 }] : [];
                const hasCompare = product.compareAtPrice > product.price;
                return (
                  <div
                    key={product.id}
                    className="group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:border-[#EF4444]/40 hover:shadow-[0_20px_40px_rgba(239,68,68,0.08)]"
                    data-shop-card
                    data-type={handleize(product.productType)}
                    data-version={version}
                  >
                    <div className="w-full aspect-square sm:aspect-auto sm:h-56 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                      {!str(s, `${version}_tag`) ? null : version === "juul2" ? (
                        <span className="absolute top-3 left-3 z-10 border backdrop-blur-md text-[8px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full bg-[#EF4444]/10 border-[#EF4444]/20 text-[#EF4444]">{str(s, "juul2_tag")}</span>
                      ) : (
                        <span className="absolute top-3 left-3 z-10 border backdrop-blur-md text-[8px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full bg-brand/10 border-brand/20 text-brand">{str(s, "juul1_tag")}</span>
                      )}
                      {product.tags[0] && (
                        <span className="absolute bottom-3 left-3 z-10 border backdrop-blur-md text-[9px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-zinc-900/10 border-zinc-900/5 text-zinc-800">{product.tags[0]}</span>
                      )}
                      <WishlistButton handle={product.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-2.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                        <HeartIcon />
                      </WishlistButton>
                      <Link href={product.url} className="w-full h-full flex items-center justify-center p-4 transition-transform duration-300 group-hover:scale-105">
                        {product.image ? (
                          <CardImage url={product.image.url} alt={product.image.alt || product.title} width={product.image.width} height={product.image.height} className="object-contain w-full h-full drop-shadow-md" />
                        ) : (
                          <PlaceholderSvg name="product-1" className="object-contain w-full h-full" />
                        )}
                      </Link>
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-center justify-center gap-3 pointer-events-none">
                        <Link href={product.url} aria-label={`View ${product.title}`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><EyeIcon /></Link>
                        {product.available && (
                          <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${product.title} to cart`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><CartIcon /></AddToCartButton>
                        )}
                      </div>
                      <div className="flex sm:hidden absolute bottom-3 right-3 z-10 gap-2">
                        <Link href={product.url} aria-label={`View ${product.title}`} className="p-2.5 rounded-full bg-white/95 text-zinc-900 border border-zinc-200 shadow-md cursor-pointer"><EyeIcon /></Link>
                        {product.available && (
                          <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${product.title} to cart`} className="p-2.5 rounded-full bg-zinc-950 text-white shadow-md cursor-pointer"><CartIcon /></AddToCartButton>
                        )}
                      </div>
                    </div>
                    <div className="mt-5 space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-between">
                        <CardRating rating={product.rating} />
                        {product.productType && <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">{product.productType}</span>}
                      </div>
                      <h3 className="text-base font-bold leading-snug min-h-[2.75rem] line-clamp-2 transition-colors text-zinc-900">
                        <Link href={product.url} className="product-title-link transition-colors cursor-pointer vp-hover-red" style={{ transition: "color 0.2s ease" }}>{product.title}</Link>
                      </h3>
                      <p className="text-[11px] sm:text-xs font-light leading-relaxed line-clamp-2 text-zinc-500">{truncateWords(product.description, 18)}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between pt-4 mt-4 border-t border-zinc-100">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-zinc-950">{money(product.price)}</span>
                        {hasCompare && <span className="text-xs line-through text-zinc-400 font-semibold">{money(product.compareAtPrice)}</span>}
                      </div>
                      {product.available ? (
                        <AddToCartButton quiet type="submit" lines={lines} className="flex items-center gap-1.5 font-bold text-[11px] sm:text-[10px] uppercase tracking-wider px-4 py-2.5 sm:py-2 rounded-full transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10">
                          <CartIcon className="w-3.5 h-3.5" />
                          {str(s, "buy_label")}
                        </AddToCartButton>
                      ) : (
                        <span className="flex items-center gap-1.5 font-bold text-[11px] sm:text-[10px] uppercase tracking-wider px-4 py-2.5 sm:py-2 rounded-full bg-zinc-100 text-zinc-400 cursor-not-allowed">{str(s, "sold_out_label")}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div data-shop-empty className="hidden text-center py-20 rounded-3xl border border-dashed mt-6 bg-white border-zinc-200">
              <svg className="w-12 h-12 mx-auto mb-4 text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>
              <h3 className="text-lg font-bold mb-1 text-zinc-950">{str(s, "empty_heading")}</h3>
              <p className="text-xs text-zinc-500">{str(s, "empty_text")}</p>
              <button type="button" data-shop-reset className="mt-4 px-5 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-black bg-brand text-white hover:bg-brand-dark transition-colors shadow-md cursor-pointer">{str(s, "reset_label")}</button>
            </div>

            {pg.pages > 1 && (
              <nav data-shop-pagination className="shop-pagination flex justify-center mt-14" role="navigation" aria-label="Pagination" dangerouslySetInnerHTML={{ __html: defaultPaginationHtml(pg, ctx?.path ?? "") }} />
            )}
          </>
        ) : (
          <div className="text-center py-20 rounded-3xl border border-dashed bg-white border-zinc-200">
            <h3 className="text-lg font-bold mb-1 text-zinc-950">{str(s, "empty_heading")}</h3>
            <p className="text-xs text-zinc-500">{str(s, "empty_text")}</p>
            <a href="/collections/all" className="inline-block mt-4 px-5 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-black bg-brand text-white hover:bg-brand-dark transition-colors shadow-md">{str(s, "browse_all_label")}</a>
          </div>
        )}

        {vmFaqs.length > 0 && (
          <div className="mt-14 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {vmFaqs.map((faq, idx) => (
                <FaqItem key={idx} question={faq.question} answer={faq.answer} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

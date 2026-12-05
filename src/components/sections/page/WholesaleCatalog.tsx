import type { SectionProps } from "../index";
import { str, num, bool, list, refHandle } from "@/lib/theme/settings";
import { getProductsByHandles, getCollectionProducts, truncateWords, type CardProduct } from "@/lib/data/products";
import { stripHtml } from "@/lib/data/content";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { brandStyle } from "./WholesaleHero";
import { WsCatalogArrows } from "./PageClient";

/**
 * The storefront has no customer accounts yet, so `customer` is always nil: no wholesale prices are
 * shown and "Login for Prices" (Shopify's customer login on the live site) leads to the application form.
 */
const LOGIN_URL = "#apply";

/** sections/wholesale-catalog.liquid */
export default async function WholesaleCatalog({ section }: SectionProps) {
  const s = section.settings;
  let products: CardProduct[] = [];
  const handles = list(s, "product_list");
  if (handles.length) products = await getProductsByHandles(handles);
  else if (str(s, "collection")) products = (await getCollectionProducts(refHandle(str(s, "collection")))).products;
  products = products.slice(0, num(s, "products_limit", 8));
  const inquireUrl = str(s, "inquire_url") || "#apply";
  return (
    <section id="catalog" className="py-16 md:py-24 transition-colors duration-500 relative overflow-hidden bg-zinc-50 scroll-mt-24" style={brandStyle(str(s, "brand_color"))} data-ws-catalog>
      <div className="absolute top-0 left-0 right-0 h-[120px] bg-gradient-to-b pointer-events-none opacity-25 from-zinc-200 to-transparent"></div>
      <div className="max-w-7xl mx-auto px-6 sm:px-8 relative">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-16">
          <div className="text-left space-y-3">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
            <div className="w-16 h-1 bg-gradient-to-r from-brand to-brand-dark rounded-full"></div>
            <p className="text-xs sm:text-sm font-bold tracking-wide uppercase pt-2 text-zinc-400">{str(s, "subtitle")}</p>
          </div>
          {products.length > 0 && <WsCatalogArrows />}
        </div>

        {products.length > 0 ? (
          <div data-ws-track className="flex overflow-x-auto gap-6 sm:gap-8 pb-10 scrollbar-none snap-x snap-mandatory scroll-smooth relative">
            {products.map((p) => {
              const img = p.image;
              const w = (n: number) => (img ? `${img.url}${img.url.includes("?") ? "&" : "?"}width=${n}` : "");
              return (
                <div key={p.id} className="group flex flex-col h-auto rounded-[2rem] border overflow-hidden p-5 transition-all duration-300 shadow-sm w-[280px] sm:w-[305px] shrink-0 snap-start bg-white border-zinc-200 hover:shadow-xl hover:border-zinc-300">
                  <div className="relative aspect-square rounded-2xl flex items-center justify-center mb-4 overflow-hidden bg-zinc-100">
                    <a href={p.url} className="w-full h-full flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={w(610)}
                          srcSet={`${w(305)} 305w, ${w(610)} 610w`}
                          sizes="305px"
                          width={610}
                          height={img.width && img.height ? Math.round((610 * img.height) / img.width) : undefined}
                          loading="lazy"
                          className="object-contain w-full h-full drop-shadow-xl"
                          alt={p.title}
                        />
                      ) : (
                        <PlaceholderSvg className="object-contain w-full h-full" />
                      )}
                    </a>
                    {str(s, "card_badge") && (
                      <div className="absolute top-4 left-4 px-2.5 py-1 rounded-full text-[8px] font-bold tracking-widest uppercase border bg-white border-zinc-200 text-zinc-500">{str(s, "card_badge")}</div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col min-w-0 text-left">
                    <h3 className="text-base font-black tracking-tight mb-2 truncate text-zinc-950">
                      <a href={p.url} className="hover:text-brand transition-colors cursor-pointer">{p.title}</a>
                    </h3>
                    <p className="text-xs leading-relaxed mb-4 flex-1 line-clamp-2 min-h-[36px] text-zinc-500" dangerouslySetInnerHTML={{ __html: truncateWords(stripHtml(p.descriptionHtml), 16) }} />
                    <div className="flex items-center justify-between py-3.5 mb-4 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                      <span>{str(s, "availability_label")}</span>
                      {(p.variant?.available ?? p.available) ? (
                        <span className="text-success font-black flex items-center gap-1">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                          {str(s, "in_stock_label")}
                        </span>
                      ) : (
                        <span className="text-zinc-400 font-black">{str(s, "out_of_stock_label")}</span>
                      )}
                    </div>
                    <div className="space-y-2.5">
                      <a href={inquireUrl} className="w-full py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer bg-zinc-950 text-white hover:bg-brand shadow-lg shadow-zinc-950/10">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="8" cy="21" r="1" />
                          <circle cx="19" cy="21" r="1" />
                          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                        </svg>
                        {str(s, "inquire_label")}
                      </a>
                      {bool(s, "show_login_button") && (
                        <a href={LOGIN_URL} className="w-full py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 border border-dashed cursor-pointer border-brand/60 text-brand bg-brand/5 hover:bg-brand/10">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                          {str(s, "login_label")}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 py-16 px-6 text-center">
            <p className="text-sm font-medium text-zinc-500">Select a collection or products in the theme editor to display them here.</p>
          </div>
        )}
      </div>
    </section>
  );
}

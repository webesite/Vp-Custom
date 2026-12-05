import Link from "next/link";
import type { SectionProps } from "../index";
import { num, str } from "@/lib/theme/settings";
import { truncateWords } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { formatMoney } from "@/lib/money-format";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";
import { ShopImage } from "@/components/ui/ShopImage";
import { ScrollSlider } from "@/components/ui/ScrollSlider";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { resolveProducts } from "./BestSellers";
import { Countdown } from "./Countdown";

const SHOP_UTC_OFFSET = "+04:00"; // Asia/Dubai — Liquid `date` parses in the shop timezone

const BagIcon = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
);

/** sections/flash-deals.liquid */
export default async function FlashDeals({ section }: SectionProps) {
  const s = section.settings;
  const [{ products: fallbackProducts }, fmt, homeSec, site] = await Promise.all([
    resolveProducts(s),
    getMoneyFormats(),
    findHomeSection(["featured", "flashDeals"]),
    getSiteSettings().catch(() => null),
  ]);
  const secProducts = await resolveHomeSectionProducts(homeSec);
  const products = secProducts.length ? secProducts : fallbackProducts;
  const eyebrow = homeSec?.fields.badge_text?.trim() || str(s, "eyebrow");
  const heading = homeSec?.fields.title?.trim() || str(s, "heading");
  const subheading = homeSec?.fields.subtitle?.trim() || str(s, "subheading");
  void site;
  const money = (n: number) => formatMoney(n, fmt.money);
  const hours = num(s, "countdown_hours", 12);
  const targetRaw = str(s, "countdown_target").trim();
  let targetMs: number | null = null;
  let remaining = hours * 3600;
  let showCountdown = true;
  if (targetRaw) {
    const parsed = Date.parse(targetRaw.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(targetRaw) ? "" : SHOP_UTC_OFFSET));
    if (!Number.isNaN(parsed)) {
      targetMs = parsed;
      remaining = Math.floor((parsed - Date.now()) / 1000);
      if (remaining <= 0) showCountdown = false;
    }
  }
  const lowStock = num(s, "low_stock_threshold", 0);
  const shown = products.slice(0, num(s, "products_limit", 8));

  return (
    <section id={`flash-deals-${section.id}`} className="py-12 sm:py-16 lg:py-24 transition-colors duration-500 relative overflow-hidden bg-white" data-countdown-hours={hours} data-countdown-target={targetRaw}>
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div className="space-y-2 text-center sm:text-left">
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <div className="w-6 h-6 rounded-lg bg-success flex items-center justify-center">
                <svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
                </svg>
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-success">{eyebrow}</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{heading}</h2>
            <p className="text-sm font-light text-zinc-500" dangerouslySetInnerHTML={{ __html: subheading }} />
          </div>
          {showCountdown && (
            <Countdown
              targetMs={targetMs}
              hours={hours}
              initialSeconds={Math.max(0, remaining)}
              timerLabel={str(s, "timer_label")}
              labels={{ d: str(s, "label_days"), h: str(s, "label_hours"), m: str(s, "label_minutes"), s: str(s, "label_seconds") }}
            />
          )}
        </div>

        {shown.length > 0 ? (
          <ScrollSlider
            step={320}
            rootClassName="relative w-full overflow-hidden py-4 group/slider"
            rootProps={{ "data-flash-slider": "" }}
            trackClassName="flash-deals-track flex gap-2 sm:gap-4 w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide pt-8 pb-10 px-4 sm:px-8"
            trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            prevButton={
              <button type="button" data-slider-prev aria-label="Previous deals" className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
              </button>
            }
            nextButton={
              <button type="button" data-slider-next aria-label="Next deals" className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
              </button>
            }
          >
            {shown.map((product) => {
              const v = product.variant;
              const hasCompare = product.compareAtPrice > product.price;
              const pct = hasCompare ? Math.round(((product.compareAtPrice - product.price) * 100) / product.compareAtPrice) : 0;
              const showStock = lowStock > 0 && v?.quantity != null && v.quantity > 0 && v.quantity <= lowStock;
              const lines = v?.available ? [{ merchandiseId: v.id, quantity: 1 }] : [];
              return (
                <div key={product.id} className="flash-deals-card snap-center">
                  <div className="flash-deals-card-inner group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 hover:-translate-y-1.5 h-full bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
                    <div className="w-full h-56 sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                      {hasCompare && <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-md bg-success">-{pct}% OFF</span>}
                      {showStock && <span className={`flash-deals-stock absolute ${hasCompare ? "top-12" : "top-3"} left-3 z-10 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border`}>Only {v!.quantity} left!</span>}
                      <WishlistButton handle={product.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-1.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
                      </WishlistButton>
                      <Link href={product.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                        {product.image ? (
                          <ShopImage src={product.image.url} width={600} alt={product.title} className="object-contain w-full h-full drop-shadow-xl" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" imgWidth={product.image.width} imgHeight={product.image.height} />
                        ) : (
                          <PlaceholderSvg className="object-contain w-full h-full" />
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
                      {str(s, "card_badge") && <span className="text-[9px] font-black uppercase tracking-widest text-success">{str(s, "card_badge")}</span>}
                      <h3 className="text-sm font-black leading-snug transition-colors text-zinc-950">
                        <Link href={product.url} className="hover:text-success cursor-pointer">{product.title}</Link>
                      </h3>
                      {product.description && <p className="text-[11px] font-light leading-relaxed text-zinc-500 line-clamp-2">{truncateWords(product.description, 16)}</p>}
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
                          {str(s, "cta_label")}
                        </AddToCartButton>
                      ) : (
                        <span className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full bg-zinc-100 text-zinc-400 cursor-not-allowed">Sold out</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </ScrollSlider>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-zinc-50/60 py-16 px-6 text-center">
            <p className="text-sm font-medium text-zinc-500">Select a collection or products in the theme editor to display them here.</p>
          </div>
        )}

        <div className="mt-8 flex items-center justify-center gap-2">
          <svg className="w-3.5 h-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
            <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
          </svg>
          <p className="text-[11px] font-medium text-zinc-400">{str(s, "footer_note")}</p>
        </div>
      </div>
    </section>
  );
}

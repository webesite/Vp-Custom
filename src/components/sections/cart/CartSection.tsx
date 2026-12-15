import type { SectionProps } from "../index";
import { bool, num, str, linkUrl } from "@/lib/theme/settings";
import { getT } from "@/lib/theme/i18n";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { liquidFloat } from "@/lib/liquid";
import { ShopImage } from "@/components/ui/ShopImage";
import { CartPageControl } from "./CartPageControl";
import { lineChoices } from "@/lib/cart-display";
import { getSiteSettings } from "@/lib/data/site-config";

const BAG = <svg className="w-9 h-9 text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>;
const ARROW = (cls: string) => <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>;
const STEP = "w-8 h-8 flex items-center justify-center rounded-full transition-colors cursor-pointer text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100";

/** sections/cart.liquid (/cart page) */
export default async function CartSection({ section, ctx }: SectionProps) {
  const s = section.settings;
  const cart = ctx?.cart ?? null;
  const t = await getT();
  const fmt = await getMoneyFormats();
  const showColour = (await getSiteSettings()).productPage?.showColour !== false;
  const money = (n: number) => formatMoney(n, fmt.money);
  const itemCount = cart?.totalQuantity ?? 0;
  const totalCents = Math.round((cart?.total ?? 0) * 100);
  const thresholdCents = Math.round((num(s, "free_shipping_threshold", 300) || 300) * 100);
  const remainingCents = Math.max(0, thresholdCents - totalCents);
  let progress: number = 100;
  if (thresholdCents > 0) progress = Math.min((totalCents * 100.0) / thresholdCents, 100);
  const progressText = progress === 100 && thresholdCents > 0 && (totalCents * 100) / thresholdCents > 100 ? "100" : liquidFloat(progress);
  const continueUrl = linkUrl(str(s, "continue_shopping_url"), "/collections/all");

  return (
    <section data-cart-page-root className="cart-page relative min-h-[70svh] bg-zinc-50 py-14 sm:py-20" id={`cart-page-${section.id}`}>
      <CartPageControl />
      <div id={`CartPageContent-${section.id}`} data-cart-page-content>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex items-baseline justify-between gap-4 mb-8">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">{t("cart.title")}</h1>
            {itemCount > 0 && <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{t("cart.item_count", { count: itemCount })}</span>}
          </div>

          {itemCount === 0 || !cart ? (
            <div className="flex flex-col items-center justify-center text-center py-20 gap-5">
              <div className="w-20 h-20 rounded-full flex items-center justify-center bg-white border border-zinc-200">{BAG}</div>
              <div className="space-y-1.5">
                <p className="text-lg font-black text-zinc-950">{t("cart.empty")}</p>
                <p className="text-sm text-zinc-500 max-w-sm">{t("cart.empty_desc")}</p>
              </div>
              <a href={continueUrl} className="mt-2 inline-flex items-center gap-2 px-7 py-4 rounded-full text-[11px] font-black uppercase tracking-widest bg-zinc-950 text-white transition-all active:scale-95 hover:bg-brand">
                {t("cart.continue_shopping")}
                {ARROW("w-3.5 h-3.5")}
              </a>
            </div>
          ) : (
            <>
              {bool(s, "show_free_shipping_bar", true) && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 mb-8">
                  {remainingCents === 0 ? (
                    <p className="text-xs font-bold text-success flex items-center gap-1.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                      {t("cart.free_shipping_unlocked")}
                    </p>
                  ) : (
                    <p className="text-xs font-bold text-zinc-700" dangerouslySetInnerHTML={{ __html: t("cart.free_shipping_progress_html", { amount: money(remainingCents / 100) }) }} />
                  )}
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progressText}%`, backgroundColor: remainingCents === 0 ? "var(--color-brand)" : "var(--color-success)" }}></div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
                <div className="space-y-3" data-cart-items>
                  {cart.lines.map((item) => (
                    <div key={item.id} className="relative flex gap-4 p-4 sm:p-5 rounded-2xl border border-zinc-200/80 bg-white" data-cart-line={item.id}>
                      <a href={item.url} className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl flex-shrink-0 overflow-hidden bg-zinc-50 border border-zinc-200 flex items-center justify-center">
                        {item.image ? (
                          <ShopImage
                            src={item.image}
                            width={240}
                            imgWidth={item.imageWidth ? Math.min(240, item.imageWidth) : undefined}
                            imgHeight={item.imageWidth && item.imageHeight ? Math.round((Math.min(240, item.imageWidth) * item.imageHeight) / item.imageWidth) : undefined}
                            alt={item.imageAlt}
                            className="w-full h-full object-contain p-1.5"
                          />
                        ) : (
                          <span className="w-8 h-8 rounded-full bg-zinc-300/40 block"></span>
                        )}
                      </a>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <a href={item.url} className="text-sm font-bold text-zinc-900 hover:text-brand transition-colors line-clamp-2">{item.productTitle}</a>
                            {lineChoices(item, showColour) && <p className="text-xs text-zinc-500 mt-0.5">{lineChoices(item, showColour)}</p>}
                          </div>
                          <button type="button" data-cart-remove aria-label={t("cart.remove_item", { title: item.productTitle })} className="flex-shrink-0 p-1.5 rounded-full transition-colors cursor-pointer hover:bg-brand/10 text-zinc-400 hover:text-brand">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                          </button>
                        </div>
                        <div className="flex items-end justify-between mt-3 gap-3">
                          <div className="inline-flex items-center rounded-full border border-zinc-200">
                            <button type="button" data-cart-decrease aria-label={t("cart.decrease_quantity")} className={STEP}>
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12" /></svg>
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              defaultValue={item.quantity}
                              key={`${item.id}:${item.quantity}`}
                              data-cart-qty-input
                              aria-label={t("cart.quantity")}
                              className="w-9 text-center text-xs font-black tabular-nums text-zinc-900 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button type="button" data-cart-increase aria-label={t("cart.increase_quantity")} className={STEP}>
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                            </button>
                          </div>
                          <div className="text-right">
                            {item.originalLineTotal !== item.lineTotal && <p className="text-xs text-zinc-400 line-through">{money(item.originalLineTotal)}</p>}
                            <p className="text-sm font-black text-zinc-950">{money(item.lineTotal)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <details className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5 group">
                    <summary className="text-xs font-bold text-zinc-700 cursor-pointer list-none flex items-center gap-2">
                      <svg className="w-4 h-4 text-zinc-400 transition-transform group-open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                      {t("cart.order_note")}
                    </summary>
                    <div className="mt-3 space-y-2">
                      <textarea data-cart-note rows={3} placeholder={t("cart.order_note_placeholder")} defaultValue={cart.note} className="w-full rounded-xl border border-zinc-200 p-3 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-950/10 resize-none" />
                      <div className="flex items-center gap-2">
                        <button type="button" data-cart-save-note className="px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest bg-zinc-950 text-white hover:bg-brand transition-colors cursor-pointer">{t("cart.save_note")}</button>
                        <span data-cart-note-status className="text-[10px] font-bold uppercase tracking-widest text-success opacity-0 transition-opacity">{t("cart.note_saved")}</span>
                      </div>
                    </div>
                  </details>
                </div>

                <div className="lg:sticky lg:top-24 rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-5">
                  <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500">{t("cart.order_summary")}</h2>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">{t("cart.subtotal")}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">{t("cart.taxes_shipping_note")}</p>
                    </div>
                    <span className="text-2xl font-black text-zinc-950" data-cart-subtotal>{money(cart.total)}</span>
                  </div>
                  <form action="/cart/checkout" method="post">
                    <button type="submit" name="checkout" className="w-full font-black uppercase tracking-widest text-xs py-4 rounded-full flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer bg-zinc-950 hover:bg-brand text-white">
                      {t("cart.proceed_to_checkout")}
                      {ARROW("w-4 h-4")}
                    </button>
                  </form>
                  <a href={continueUrl} className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[11px] font-black uppercase tracking-widest border border-zinc-200 text-zinc-700 hover:bg-zinc-100 hover:border-zinc-300 transition-all">
                    {t("cart.continue_shopping")}
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

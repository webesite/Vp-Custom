import { starsOf } from "@/lib/rating";
import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getT } from "@/lib/theme/i18n";
import { parseGid } from "@/lib/db";
import { getProductReviewsForStore, getSiteSettings } from "@/lib/data/site-config";
import type { MetaObject } from "@/lib/data/metafields";
import { liquidFloat } from "@/lib/liquid";
import { ReviewCard, reviewFromMetaobject, type ReviewData } from "@/components/product/ReviewCard";
import { ReviewsControl } from "@/components/product/ReviewsControl";

const STAR = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";
const RTAB = "j1-rtab px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer bg-zinc-100 hover:bg-zinc-200 text-zinc-600";
const round1 = (n: number) => Math.round(n * 10) / 10;
const ratingOf = starsOf;

/** sections/juul1-product-reviews.liquid — Universal Admin product_reviews + vm_product_review win over custom.product_reviews. */
export default async function ProductReviews({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const mf = product?.metafields ?? {};
  const [t, siteSettings] = await Promise.all([getT(), getSiteSettings().catch(() => null)]);
  const highlights = (siteSettings?.productPage?.reviewHighlights ?? []).filter((h) => h.trim());
  const defaultHighlights = ["Same-Day UAE Delivery", "100% Sealed Genuine"];
  const activeHighlights = highlights.length ? highlights : defaultHighlights;
  const productIdNum = product ? parseGid(product.id, "Product") : null;
  const storeReviews = productIdNum ? await getProductReviewsForStore(productIdNum) : [];
  const legacyItems = Array.isArray(mf["custom.product_reviews"]) ? (mf["custom.product_reviews"] as MetaObject[]) : [];

  const cards: (ReviewData & { key: string })[] = storeReviews.length
    ? storeReviews.map((r) => ({
        key: r.id,
        author: r.author,
        rating: r.rating,
        date: r.createdAt,
        comment: r.title ? `${r.title} — ${r.body}` : r.body,
        tag: r.verified ? "Verified Buyer" : "",
        helpful: 0,
      }))
    : legacyItems.map((r) => ({ key: r.id, ...reviewFromMetaobject(r) }));

  let sum = 0;
  let count = 0;
  let score = 0;
  for (const r of cards) {
    const v = ratingOf(r.rating);
    if (v > 0) {
      sum += v;
      count++;
    }
  }
  if (count > 0) score = round1(sum / count);
  else if (mf["reviews.rating"] != null && mf["reviews.rating"] !== "") {
    score = round1(ratingOf(mf["reviews.rating"]));
    count = Number(mf["reviews.rating_count"]) || 0;
  } else if (mf["custom.rating"] != null && mf["custom.rating"] !== "") {
    score = round1(ratingOf(mf["custom.rating"]));
    count = Number(mf["custom.rating_count"]) || 0;
  }
  const note = count === 1 ? "Based on 1 verified customer review." : count > 1 ? `Based on ${count} verified customer reviews.` : "";
  const hasScore = score > 0;
  const dashOffset = Math.round(351 - (351 * score) / 5);
  const roundedStars = Math.round(score);

  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900 text-left" data-j1-reviews>
      <ReviewsControl root="[data-j1-reviews]" filterAttr="data-j1-rfilter" />
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="text-center md:text-left">
              <div className="flex items-center justify-center gap-2 mb-2 text-brand md:justify-start">
                <svg className="w-4 h-4 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>
                <span className="text-[10px] font-black uppercase tracking-widest">{str(s, "eyebrow")}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-zinc-950">{str(s, "heading")}</h3>
            </div>
            {cards.length > 0 && (
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <button type="button" data-j1-rfilter="all" className={RTAB.replace("j1-rtab ", "j1-rtab is-active ")}>All Reviews</button>
                <button type="button" data-j1-rfilter="5" className={RTAB}>5 Stars</button>
                <button type="button" data-j1-rfilter="4" className={RTAB}>4 Stars</button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-6">
              {hasScore && (
                <div className="p-8 rounded-3xl border text-center space-y-4 bg-white border-zinc-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Verified Average Score</p>
                  <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                    <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                      <circle cx="64" cy="64" r="56" stroke="#F4F4F5" strokeWidth="8" fill="transparent" />
                      <circle className="stroke-brand" cx="64" cy="64" r="56" strokeWidth="8" fill="transparent" strokeDasharray="351" strokeDashoffset={dashOffset} strokeLinecap="round" />
                    </svg>
                    <div className="flex flex-col items-center">
                      <span className="text-3xl font-black text-zinc-950">{liquidFloat(score)}</span>
                      <span className="text-[9px] uppercase font-bold text-zinc-500">Out of 5</span>
                    </div>
                  </div>
                  <div className="flex justify-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <svg key={i} className="w-4 h-4" fill={i <= roundedStars ? "#F59E0B" : "#E4E4E7"} viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
                    ))}
                  </div>
                  {note && <p className="text-[11px] text-zinc-500 font-medium">{note}</p>}
                </div>
              )}
              <div className="p-6 rounded-3xl border space-y-3 bg-zinc-50/50 border-zinc-200 text-center md:text-left">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Service Highlights</h4>
                <div className="flex flex-wrap justify-center gap-2 md:justify-start">
                  {activeHighlights.map((h, i) => (
                    <span key={i} className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand/10 text-brand">{h}</span>
                  ))}
                  {hasScore && <span className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand/10 text-brand">Rated {liquidFloat(score)} / 5</span>}
                </div>
              </div>
            </div>
            <div className="md:col-span-8 space-y-5">
              {cards.length ? (
                cards.map(({ key, ...r }) => <ReviewCard key={key} {...r} />)
              ) : (
                <div className="p-8 rounded-3xl border border-dashed border-zinc-200 bg-white text-center">
                  <p className="text-sm font-bold text-zinc-900">{t("products.reviews.empty_heading")}</p>
                  <p className="text-xs text-zinc-500 mt-1">{t("products.reviews.empty_text")}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

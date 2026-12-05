import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields, getProductReviewsForStore } from "@/lib/data/site-config";
import type { MetaObject } from "@/lib/data/metafields";
import { ReviewCard, reviewFromMetaobject, type ReviewData } from "@/components/product/ReviewCard";
import { ReviewsControl } from "@/components/product/ReviewsControl";

const TAB = "px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer bg-zinc-100 hover:bg-zinc-200 text-zinc-600";

/** sections/collection-reviews.liquid */
export default async function CollectionReviews({ section, ctx }: SectionProps) {
  const s = section.settings;
  const colProducts = ctx?.collection?.allProducts ?? [];
  const productIds = colProducts
    .slice(0, 12)
    .map((p) => parseGid(p.id, "Product"))
    .filter((id): id is number => id !== null);
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const [perProduct, vm] = await Promise.all([
    Promise.all(productIds.map((pid) => getProductReviewsForStore(pid))),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const aggReviews = perProduct.flat();
  const vmReviews = (vm.reviews && typeof vm.reviews === "object" ? vm.reviews : null) as {
    heading?: string;
    score?: string;
    scoreNote?: string;
    highlight1?: string;
    highlight2?: string;
    highlight3?: string;
    items?: { author?: string; rating?: number; date?: string; tag?: string; comment?: string }[];
  } | null;

  const mfReviews = ctx?.collection?.metafields["custom.collection_reviews"];
  const reviews: ReviewData[] = vmReviews?.items?.length
    ? vmReviews.items.map((r) => ({
        author: String(r.author ?? ""),
        rating: Number(r.rating ?? 5),
        date: String(r.date ?? ""),
        comment: String(r.comment ?? ""),
        tag: String(r.tag ?? ""),
        helpful: 0,
      }))
    : aggReviews.length
      ? aggReviews.map((r) => ({
          author: r.author,
          rating: r.rating,
          date: r.createdAt,
          comment: r.title ? `${r.title} — ${r.body}` : r.body,
          tag: r.verified ? "Verified Buyer" : "",
          helpful: 0,
        }))
      : Array.isArray(mfReviews) && mfReviews.length
        ? (mfReviews as MetaObject[]).map(reviewFromMetaobject)
        : orderedBlocks(section).map((b) => ({
            author: str(b.settings, "author"),
            rating: b.settings?.rating,
            date: b.settings?.date,
            comment: str(b.settings, "comment"),
            tag: str(b.settings, "tag"),
            helpful: b.settings?.helpful,
          }));

  const aggScore = vmReviews?.score?.trim()
    ? vmReviews.score.trim()
    : aggReviews.length
      ? String(Math.round((aggReviews.reduce((acc, r) => acc + r.rating, 0) / aggReviews.length) * 10) / 10)
      : str(s, "score");
  const aggNote = vmReviews?.scoreNote?.trim()
    ? vmReviews.scoreNote.trim()
    : aggReviews.length
      ? `Based on ${aggReviews.length} verified customer review${aggReviews.length === 1 ? "" : "s"}.`
      : str(s, "score_note");
  const highlights = [
    vmReviews?.highlight1?.trim() || str(s, "highlight_1"),
    vmReviews?.highlight2?.trim() || str(s, "highlight_2"),
    vmReviews?.highlight3?.trim() || str(s, "highlight_3"),
  ].filter(Boolean);
  const sectionHeading = vmReviews?.heading?.trim() || str(s, "heading");
  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900 text-left" data-collection-reviews>
      <ReviewsControl root="[data-collection-reviews]" filterAttr="data-cr-filter" />
      <div className="max-w-7xl mx-auto px-6">
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="text-center md:text-left">
              <div className="flex items-center justify-center gap-2 mb-2 text-brand md:justify-start">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>
                <span className="text-[10px] font-black uppercase tracking-widest">{str(s, "eyebrow")}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-zinc-950">{sectionHeading}</h3>
            </div>
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <button type="button" data-cr-filter="all" className={`cr-rtab is-active ${TAB}`}>{str(s, "all_label")}</button>
              <button type="button" data-cr-filter="5" className={`cr-rtab ${TAB}`}>{str(s, "five_star_label")}</button>
              <button type="button" data-cr-filter="4" className={`cr-rtab ${TAB}`}>{str(s, "four_star_label")}</button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-6">
              <div className="p-8 rounded-3xl border text-center space-y-4 bg-white border-zinc-200 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{str(s, "score_label")}</p>
                <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                  <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                    <circle cx="64" cy="64" r="56" stroke="#F4F4F5" strokeWidth="8" fill="transparent" />
                    <circle className="stroke-brand" cx="64" cy="64" r="56" strokeWidth="8" fill="transparent" strokeDasharray="351" strokeDashoffset="10" strokeLinecap="round" />
                  </svg>
                  <div className="flex flex-col items-center">
                    <span className="text-3xl font-black text-zinc-950">{aggScore}</span>
                    <span className="text-[9px] uppercase font-bold text-zinc-500">Out of 5</span>
                  </div>
                </div>
                <div className="flex justify-center gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <svg key={i} className="w-4 h-4 fill-amber-400 text-amber-400" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-500 font-medium">{aggNote}</p>
              </div>
              <div className="p-6 rounded-3xl border space-y-3 bg-zinc-50/50 border-zinc-200 text-center md:text-left">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{str(s, "highlights_label")}</h4>
                <div className="flex flex-wrap justify-center gap-2 md:justify-start">
                  {highlights.map((h, i) => (
                    <span key={i} className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-success/10 text-success">{h}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="md:col-span-8 space-y-5">
              {reviews.map((r, i) => (
                <ReviewCard key={i} {...r} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

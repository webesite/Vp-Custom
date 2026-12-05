/** snippets/juul1-product-review-card.liquid */
import { starsOf } from "@/lib/rating";

const STAR = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";

export type ReviewData = { author: string; rating: unknown; date?: unknown; comment: string; tag?: string; helpful?: unknown };

/** Liquid `rating.rating | default: rating.value | default: rating | plus: 0`, 0 → 5, clamp 1..5. */
export function reviewStars(rating: unknown): number {
  let n = starsOf(rating);
  if (n === 0) n = 5;
  return Math.min(5, Math.max(1, Math.round(n)));
}

const longDate = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dubai", month: "long", day: "2-digit", year: "numeric" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("month")} ${get("day")}, ${get("year")}`;
};

/**
 * Liquid `date | date: '%B %d, %Y'` when the value parses as a date; otherwise shown as-is.
 * Ruby's date parser reads a weekday name anywhere in the text ("mon" in "1 month ago") and then
 * fills the date in with today, so the live site shows today's date for such labels; mirrored here.
 */
export function reviewDate(date: unknown): string {
  if (date == null || date === "") return "";
  const s = String(date);
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const hasMonthName = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(s);
    if (!hasMonthName && /\b(sun|mon|tue|wed|thu|fri|sat)[^-/\d\s]*/i.test(s)) return longDate(new Date());
    return s;
  }
  const d = new Date(s.length === 10 ? `${s}T00:00:00+04:00` : s);
  if (Number.isNaN(d.getTime())) return s;
  return longDate(d);
}

export function ReviewCard({ author, rating, date, comment, tag, helpful }: ReviewData) {
  const stars = reviewStars(rating);
  const initials = author
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.slice(0, 1).toUpperCase())
    .join("");
  return (
    <div className="p-6 rounded-3xl border relative overflow-hidden transition-all duration-300 hover:scale-[1.01] bg-white border-zinc-200 hover:border-zinc-300 shadow-sm text-center sm:text-left" data-j1-review data-rating={stars}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr flex items-center justify-center text-xs font-black shadow-md from-brand to-brand-dark text-white">{initials}</div>
          <div>
            <div className="flex items-center justify-center gap-2 flex-wrap sm:justify-start">
              <span className="text-sm font-black text-zinc-900">{author}</span>
              <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-brand/10 text-brand border border-brand/25">&#10003; Verified Buyer</span>
            </div>
            {tag ? <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Purchased: {tag}</span> : null}
          </div>
        </div>
        <div className="flex flex-col items-center sm:items-end">
          <span className="text-[10px] text-zinc-500 font-semibold">{reviewDate(date)}</span>
          <div className="flex items-center gap-0.5 mt-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <svg key={i} className="w-3.5 h-3.5" fill={i <= stars ? "#F59E0B" : "#E4E4E7"} viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs sm:text-sm font-light leading-relaxed text-zinc-700">&quot;<span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: comment }} />&quot;</p>
      <div className="flex flex-col items-center gap-2 pt-4 mt-4 border-t border-dashed border-zinc-200 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <button type="button" data-j1-helpful className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full border transition-all cursor-pointer bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950">
          <svg className="w-3 h-3 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v12" /><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></svg>
          Helpful (<span data-j1-helpful-count>{Number(helpful) || 0}</span>)
        </button>
        <span className="text-[8px] uppercase tracking-widest text-zinc-500 font-bold">&#128737;&#65039; Secure Feedback</span>
      </div>
    </div>
  );
}

/** Review metaobject (customer_name, stars, timestamp, quote, tag, helpful) → card data. */
export function reviewFromMetaobject(m: { fields: Record<string, unknown> }): ReviewData {
  const f = m.fields;
  return { author: String(f.customer_name ?? ""), rating: f.stars, date: f.timestamp, comment: String(f.quote ?? ""), tag: f.tag ? String(f.tag) : "", helpful: f.helpful };
}

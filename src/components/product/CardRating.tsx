import { getT } from "@/lib/theme/i18n";

/** snippets/product-card-rating.liquid — renders nothing without review data. */
export async function CardRating({ rating }: { rating: { avg: number; count: number } | null }) {
  if (!rating || rating.avg <= 0) return null;
  const t = await getT();
  // Liquid prints floats with at least one decimal (5.0, 4.7)
  const avg = Number.isInteger(rating.avg) ? rating.avg.toFixed(1) : String(rating.avg);
  return (
    <div className="flex items-center gap-1">
      <span className="sr-only">{t("products.card.rating_label", { rating: avg })}</span>
      <svg className="w-3.5 h-3.5" fill="#F59E0B" stroke="#F59E0B" viewBox="0 0 24 24" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /></svg>
      <span className="text-xs font-bold text-zinc-800" aria-hidden="true">{avg}</span>
      {rating.count > 0 && <span className="text-[10px] font-semibold text-zinc-400">({t("products.card.review_count", { count: rating.count })})</span>}
    </div>
  );
}

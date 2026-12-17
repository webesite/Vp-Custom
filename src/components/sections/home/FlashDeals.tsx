import Link from "next/link";
import type { SectionProps } from "../index";
import { num, str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { formatMoney } from "@/lib/money-format";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";
import { ScrollSlider } from "@/components/ui/ScrollSlider";
import { resolveProducts } from "./BestSellers";
import { Countdown } from "./Countdown";
import { ProductCard, fromCardProduct } from "@/components/product/ProductCard";

const SHOP_UTC_OFFSET = "+04:00"; // Asia/Dubai — Liquid `date` parses in the shop timezone

/** sections/flash-deals.liquid */
export default async function FlashDeals({ section }: SectionProps) {
  const s = section.settings;
  const [{ products: fallbackProducts, collectionUrl, collectionTitle }, fmt, homeSec, site] = await Promise.all([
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

  const arrow = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  const badge = str(s, "card_badge") || "Flash Deal";
  const addLabel = (str(s, "cta_label") || "Add to cart").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const viewAll = collectionUrl || "/collections/deals";
  const allLabel = collectionTitle ? `View All ${collectionTitle}` : "View All Deals";

  return (
    <section id={`flash-deals-${section.id}`} className="vp-bsx vp-fdx" data-countdown-hours={hours} data-countdown-target={targetRaw}>
      <div className="vp-bsx__inner">
        <header className="vp-bsx__head vp-fdx__head">
          {eyebrow && (
            <span className="vp-bsx__eyebrow vp-fdx__eyebrow">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" /></svg>
              {eyebrow}
            </span>
          )}
          <h2 className="vp-bsx__title">{heading}</h2>
          <span className="vp-bsx__bar" aria-hidden="true" />
          {subheading && <p className="vp-bsx__sub" dangerouslySetInnerHTML={{ __html: subheading }} />}
          {showCountdown && (
            <div className="vp-fdx__timer">
              <Countdown
                targetMs={targetMs}
                hours={hours}
                initialSeconds={Math.max(0, remaining)}
                timerLabel={str(s, "timer_label")}
                labels={{ d: str(s, "label_days"), h: str(s, "label_hours"), m: str(s, "label_minutes"), s: str(s, "label_seconds") }}
              />
            </div>
          )}
        </header>

        {shown.length > 0 ? (
          <ScrollSlider
            rootClassName="vp-bsx__slider"
            rootProps={{ "data-flash-slider": "" }}
            trackClassName="vp-bsx__track"
            trackStyle={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            step={340}
            prevButton={<button type="button" data-slider-prev aria-label="Previous deals" className="vp-bsx__nav vp-bsx__nav--prev">{arrow("m15 18-6-6 6-6")}</button>}
            nextButton={<button type="button" data-slider-next aria-label="Next deals" className="vp-bsx__nav vp-bsx__nav--next">{arrow("m9 18 6-6-6-6")}</button>}
          >
            {shown.map((product, i) => {
              return (
                <ProductCard key={product.id} p={fromCardProduct(product)} money={money} index={i} badge={product.compareAtPrice > product.price ? undefined : { label: badge, kind: "plain", icon: "fire" }} lowStock={lowStock} addLabel={addLabel} />
              );
            })}
          </ScrollSlider>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 py-16 px-6 text-center">
            <p className="text-sm font-medium text-zinc-500">Select a collection or products in the theme editor to display them here.</p>
          </div>
        )}

        {shown.length > 0 && (
          <div className="vp-bsx__foot vp-fdx__foot">
            <Link href={viewAll} className="vp-bsx__all">
              {allLabel}
              {arrow("M5 12h14M12 5l7 7-7 7")}
            </Link>
            {str(s, "footer_note") && <p className="vp-fdx__note">{str(s, "footer_note")}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

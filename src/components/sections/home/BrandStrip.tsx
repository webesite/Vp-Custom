import Link from "next/link";
import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { imageUrl, linkUrl, refHandle, str } from "@/lib/theme/settings";
import { getBrandTiles } from "@/lib/data/brands";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";

/**
 * "Shop by brand": one tile per brand collection (name, number of kits, starting price and a kit
 * photo or the brand's logo). Brands are blocks, so Admin can add, remove and reorder them.
 */
export default async function BrandStrip({ section }: SectionProps) {
  const s = section.settings;
  const blocks = orderedBlocks(section).filter((b) => b.type === "brand");
  const handles = blocks.map((b) => refHandle(str(b.settings, "collection"))).filter(Boolean);
  const [tiles, fmt] = await Promise.all([getBrandTiles(handles), getMoneyFormats()]);
  if (!tiles.length) return null;
  const byHandle = new Map(blocks.map((b) => [refHandle(str(b.settings, "collection")), b.settings]));
  const kits = str(s, "kits_label") || "kits";
  const from = str(s, "from_label") || "From";
  const viewAll = str(s, "view_all_label");

  return (
    <section className="vp-brands">
      <div className="vp-brands__in">
        <header className="vp-brands__head">
          <div>
            {str(s, "eyebrow") && <span className="vp-brands__eyebrow">{str(s, "eyebrow")}</span>}
            {str(s, "heading") && <h2 className="vp-brands__title">{str(s, "heading")}</h2>}
          </div>
          {viewAll && (
            <Link href={linkUrl(str(s, "view_all_url"), "/collections/pod-systems")} className="vp-brands__all">
              {viewAll}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </header>
        <ul className="vp-brands__grid">
          {tiles.map((t) => {
            const b = byHandle.get(t.handle) ?? {};
            const logo = str(b, "logo");
            const tagline = str(b, "tagline");
            return (
              <li key={t.handle}>
                <Link href={t.url} className="vp-brand" aria-label={`Shop ${t.title} pod kits`}>
                  <span className="vp-brand__text">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="vp-brand__logo" src={imageUrl(logo, 300)} alt={t.title} loading="lazy" />
                    ) : (
                      <span className="vp-brand__name">{t.title}</span>
                    )}
                    {tagline && <span className="vp-brand__tag">{tagline}</span>}
                    <span className="vp-brand__meta">
                      {t.count} {kits}
                      {t.minPrice != null && (
                        <>
                          {" · "}
                          {from} {formatMoney(t.minPrice, fmt.money)}
                        </>
                      )}
                    </span>
                  </span>
                  {t.image && (
                    <span className="vp-brand__pic">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${t.image}&width=240`} alt="" loading="lazy" />
                    </span>
                  )}
                  <span className="vp-brand__go" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 17 17 7M8 7h9v9" />
                    </svg>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

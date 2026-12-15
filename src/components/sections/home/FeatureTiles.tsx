import Link from "next/link";
import type { SectionProps } from "../index";
import { imageUrl, linkUrl, refHandle, str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { getBrandTiles } from "@/lib/data/brands";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";

/** Big category tiles under the hero (two per row on desktop): title, short lines and a link over a studio photo. */
export default async function FeatureTiles({ section }: SectionProps) {
  const s = section.settings;
  const blocks = orderedBlocks(section).filter((b) => b.type === "tile");
  const handles = blocks.map((b) => refHandle(str(b.settings, "collection"))).filter(Boolean);
  const [stats, fmt] = await Promise.all([getBrandTiles(handles).catch(() => []), getMoneyFormats()]);
  const by = new Map(stats.map((t) => [t.handle, t]));
  const kitsLabel = str(s, "kits_label", "{n} kits");
  const fromLabel = str(s, "from_label", "From");

  const tiles = blocks
    .map((b) => {
      const bs = b.settings;
      const h = refHandle(str(bs, "collection"));
      const st = h ? by.get(h) : undefined;
      const image = str(bs, "image");
      if (!image) return null;
      const statLine = st && st.count > 0 && str(bs, "show_stats", "yes") !== "no"
        ? `${kitsLabel.replace("{n}", String(st.count))}${st.minPrice ? ` · ${fromLabel} ${formatMoney(st.minPrice, fmt.money)}` : ""}`
        : "";
      return {
        id: b.id,
        title: str(bs, "title") || st?.title || "",
        line: str(bs, "line"),
        statLine,
        badge: str(bs, "badge"),
        link: str(bs, "link_label", "Shop now"),
        url: linkUrl(str(bs, "link"), "") || st?.url || "/collections/all",
        image,
        alt: str(bs, "image_alt") || str(bs, "title") || st?.title || "",
        tone: str(bs, "tone", "light"),
      };
    })
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  if (!tiles.length) return null;

  return (
    <section className="vp-ft">
      <div className="vp-ft__grid">
        {tiles.map((t) => (
          <Link key={t.id} href={t.url} className={`vp-ft__tile vp-ft__tile--${t.tone}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="vp-ft__img"
              src={imageUrl(t.image, 1200)}
              srcSet={[600, 900, 1200].map((w) => `${imageUrl(t.image, w)} ${w}w`).join(", ")}
              sizes="(min-width: 768px) 50vw, 100vw"
              width={1200}
              height={900}
              alt={t.alt}
              loading="lazy"
              decoding="async"
            />
            <span className="vp-ft__copy">
              <span className="vp-ft__title">{t.title}</span>
              {t.line && <span className="vp-ft__line vp-ft__line--note">{t.line}</span>}
              {t.statLine && <span className="vp-ft__line">{t.statLine}</span>}
              <span className="vp-ft__cta">
                {t.badge && <span className="vp-ft__badge">{t.badge}</span>}
                <span className="vp-ft__more">
                  {t.link} <span aria-hidden="true">›</span>
                </span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

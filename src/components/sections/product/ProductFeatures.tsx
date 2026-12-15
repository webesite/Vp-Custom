import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";

const SVG = { className: "w-5 h-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const ICONS = [
  <svg key="0" {...SVG}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></svg>,
  <svg key="1" {...SVG}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg>,
  <svg key="2" {...SVG}><rect width="20" height="12" x="2" y="6" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></svg>,
  <svg key="3" {...SVG}><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></svg>,
];

/** sections/juul1-product-features.liquid (trust badges) */
export default async function ProductFeatures({ section }: SectionProps) {
  const siteSettings = await getSiteSettings();
  const adminBadges = (siteSettings.productPage?.trustBadges ?? []).filter((b) => b.title?.trim());
  const items = adminBadges.length
    ? adminBadges.map((b, i) => ({ key: `badge-${i}`, title: b.title, text: b.sub || "" }))
    : orderedBlocks(section).map((b) => ({ key: b.id, title: str(b.settings, "title"), text: str(b.settings, "text") }));

  // one slim white bar under the product card: icon + title + line, divided into four
  return (
    <section className="vp-pf">
      <ul className="vp-pf__bar">
        {items.map((item, i) => (
          <li key={item.key}>
            <span className="vp-pf__ico">{ICONS[i % 4]}</span>
            <span>
              <b>{item.title}</b>
              {item.text && <small>{item.text}</small>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

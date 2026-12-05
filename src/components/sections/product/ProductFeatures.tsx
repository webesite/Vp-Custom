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

  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-white text-zinc-900" style={{ ["--color-brand" as string]: "#10b981" }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="rounded-3xl border border-zinc-200 bg-zinc-50 px-4 py-4 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((item, i) => (
              <div key={item.key} className="p-5 rounded-2xl flex flex-col items-center text-center gap-3 transition-colors bg-white border border-zinc-200 hover:border-zinc-300 sm:items-start sm:text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br from-brand to-brand-dark shadow-lg shadow-brand/20 text-white">{ICONS[i % 4]}</div>
                <div>
                  <h4 className="text-sm font-bold mb-1 text-zinc-900">{item.title}</h4>
                  <p className="text-xs font-medium text-zinc-500">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

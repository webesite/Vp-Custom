import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { num, str } from "@/lib/theme/settings";
import { getContentItems, getSiteSettings } from "@/lib/data/site-config";
import { HappyClientsRoot, HcCounter } from "./HappyClientsClient";

const STAR = "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2";

/** sections/happy-clients.liquid */
export default async function HappyClients({ section }: SectionProps) {
  const s = section.settings;
  const themeBlocks = orderedBlocks(section);
  const [dbTestimonials, site] = await Promise.all([
    getContentItems("testimonial").catch(() => []),
    getSiteSettings().catch(() => null),
  ]);
  const cards = dbTestimonials.length
    ? dbTestimonials.map((t) => ({
        id: t.id,
        name: t.fields.name || "Customer",
        comment: t.fields.review || "",
        product: t.fields.title || "Verified Order",
        role: t.fields.role || "Verified Buyer",
        accent: "#10B981",
        rating: 5,
      }))
    : themeBlocks.map((b) => ({
        id: b.id,
        name: str(b.settings, "name"),
        comment: str(b.settings, "comment"),
        product: str(b.settings, "product"),
        role: str(b.settings, "role"),
        accent: str(b.settings, "accent_color", "#10B981"),
        rating: num(b.settings, "rating", 5),
      }));

  const statValue = (i: number) => {
    if (i === 1 && site?.home?.trustStats?.customers) return `${site.home.trustStats.customers.toLocaleString()}+`;
    if (i === 2 && site?.home?.trustStats?.reviews) return `${site.home.trustStats.reviews.toLocaleString()}+`;
    return str(s, `stat_${i}_value`);
  };

  return (
    <HappyClientsRoot id={`happy-clients-${section.id}`}>
      <div className="max-w-7xl mx-auto px-6 mb-8 sm:mb-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-3 text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{str(s, "eyebrow")}</span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
              {str(s, "heading")} <span style={{ color: "var(--color-rating)" }}>★</span>
            </h2>
            <p className="text-sm font-light max-w-lg mx-auto md:mx-0 leading-relaxed text-zinc-500" dangerouslySetInnerHTML={{ __html: str(s, "subheading") }} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-3 sm:px-5 py-4 rounded-2xl border text-center bg-white border-zinc-200 shadow-sm overflow-hidden">
                <HcCounter raw={statValue(i)} />
                <p className="text-[10px] uppercase tracking-widest font-bold mt-0.5 text-zinc-400">{str(s, `stat_${i}_label`)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      {cards.length > 0 && (
        <div className="hc-marquee relative w-full overflow-hidden">
          <div className="hc-fade hc-fade-left absolute left-0 top-0 bottom-0 w-10 sm:w-20 z-10 pointer-events-none"></div>
          <div className="hc-fade hc-fade-right absolute right-0 top-0 bottom-0 w-10 sm:w-20 z-10 pointer-events-none"></div>
          <div className="hc-track flex" style={{ animationDuration: `${str(s, "marquee_speed")}s` }}>
            {[1, 2].flatMap((pass) =>
              cards.map((b) => {
                const initials = b.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p.slice(0, 1)).join("").toUpperCase();
                return (
                  <div key={`${pass}-${b.id}`} className="hc-card w-[260px] sm:w-[340px] shrink-0 mx-2 sm:mx-3 p-6 rounded-3xl border flex flex-col gap-4 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)]" aria-hidden={pass === 2 ? true : undefined}>
                    <div className="flex items-center justify-between">
                      <div className="hc-stars flex gap-0.5" data-hc-stars aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n, i) => (
                          <svg key={n} className="hc-star w-3.5 h-3.5" viewBox="0 0 24 24" style={{ fill: n <= b.rating ? "var(--color-rating)" : "none", stroke: "var(--color-rating)", ["--star-i" as string]: i }} strokeWidth="1.5">
                            <polygon points={STAR} />
                          </svg>
                        ))}
                      </div>
                      <svg className="w-6 h-6 opacity-10" style={{ color: b.accent }} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
                        <path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
                      </svg>
                    </div>
                    <p className="text-sm leading-relaxed font-light flex-1 text-zinc-600">&ldquo;{b.comment}&rdquo;</p>
                    <span className="text-[9px] uppercase font-black tracking-widest px-3 py-1 rounded-full w-fit" style={{ backgroundColor: `color-mix(in srgb, ${b.accent} 12%, transparent)`, color: b.accent }}>
                      {b.product}
                    </span>
                    <div className="flex items-center gap-3 pt-1 border-t border-zinc-100">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0" style={{ backgroundColor: b.accent }}>{initials}</div>
                      <div className="min-w-0">
                        <p className="text-xs font-black truncate text-zinc-950">{b.name}</p>
                        <p className="text-[10px] font-medium text-zinc-400">
                          {b.role} · {str(s, "verified_label")}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }),
            )}
          </div>
        </div>
      )}
    </HappyClientsRoot>
  );
}

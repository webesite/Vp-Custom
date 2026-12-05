import type { SectionProps } from "../index";
import { str, linkUrl } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";
import { CountUp } from "./PageClient";

/** `setting | newline_to_br | split: '<br />'`, each line stripped, blank lines skipped. */
export const textLines = (v: string) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
/** Ruby `split('|')` (trailing empty fields dropped); a missing part renders as "". */
export const pipeParts = (v: string) => {
  const p = v.split("|");
  while (p.length && p[p.length - 1] === "") p.pop();
  return p;
};

/** Liquid outputs these settings unescaped. */
const Raw = ({ as: Tag = "span", html, className }: { as?: "span" | "p" | "h3" | "h4" | "div"; html: string; className?: string }) => (
  <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

const SVG = {
  cart: (
    <>
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </>
  ),
  card: (
    <>
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </>
  ),
  truck: (
    <>
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </>
  ),
  shield: (
    <>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </>
  ),
  cash: (
    <>
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  phone: (
    <>
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </>
  ),
};

const Icon = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const FEATURE_ICONS = [SVG.card, SVG.truck, SVG.shield, SVG.refresh];
const PAYMENT_ICONS = [SVG.card, SVG.phone, SVG.phone, SVG.cash];

/** sections/about-us.liquid */
export default async function AboutUs({ section }: SectionProps) {
  const s = section.settings;
  const site = await getSiteSettings();
  const aboutStats = site.pages?.aboutStats?.length
    ? site.pages.aboutStats.map((st) => ({ value: st.value, label: st.label }))
    : textLines(str(s, "stats")).map((stat) => {
        const parts = pipeParts(stat);
        return { value: (parts[0] ?? "").trim(), label: parts[1] ?? "" };
      });
  const aboutFeatures = site.pages?.aboutValues?.length
    ? site.pages.aboutValues.map((v) => ({ title: v.title, text: v.text }))
    : textLines(str(s, "features")).map((feature) => {
        const parts = pipeParts(feature);
        return { title: parts[0] ?? "", text: parts[1] ?? "" };
      });
  const shopUrl = linkUrl(str(s, "cta_link"), "/collections/all") || "/collections/all";
  return (
    <section className="about-us bg-zinc-50 text-zinc-900">
      <div className="min-h-screen pt-32 pb-12 sm:pb-16 lg:pb-20 px-4 sm:px-6 w-full max-w-7xl mx-auto">
        {/* 1. Hero */}
        <div className="flex flex-col items-center text-center mb-16 sm:mb-24 lg:mb-32">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-6 bg-brand/10 text-brand">
            <Icon className="w-4 h-4">{SVG.cart}</Icon>
            {str(s, "hero_badge")}
          </div>
          <h1 className="text-5xl sm:text-6xl md:text-8xl font-black tracking-tighter mb-6 sm:mb-8 leading-tight">
            {str(s, "hero_heading")} <br />
            <span className="inline-block pr-1 text-transparent bg-clip-text bg-gradient-to-r from-brand to-brand-dark">{str(s, "hero_accent")}</span>
          </h1>
          <Raw as="p" className="max-w-2xl text-lg sm:text-2xl leading-relaxed text-zinc-600" html={str(s, "hero_subtitle")} />
        </div>

        {/* 2. Journey + stats */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <div className="p-6 sm:p-8 md:p-12 rounded-[2.5rem] border bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-center">
              <div className="pr-0 lg:pr-8">
                <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">{str(s, "journey_heading")}</h2>
                <Raw as="div" className="text-lg leading-relaxed text-zinc-600 space-y-6" html={str(s, "journey_body")} />
              </div>
              <div className="grid grid-cols-2 gap-4 md:gap-6">
                {aboutStats.map((stat, i) => (
                  <div key={i} className="p-6 sm:p-8 rounded-3xl border flex flex-col justify-center items-center text-center transition-all hover:scale-105 bg-zinc-50 border-zinc-200">
                    <CountUp className="text-4xl sm:text-5xl font-black text-brand mb-2 j1-countup" value={stat.value} />
                    <Raw as="p" className="text-xs sm:text-sm font-bold uppercase tracking-widest text-zinc-500" html={stat.label} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Core features */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-10 sm:mb-16 tracking-tight">{str(s, "features_heading")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {aboutFeatures.map((feature, i) => (
              <div key={i} className="p-6 sm:p-8 rounded-[2rem] border transition-all hover:-translate-y-2 bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 sm:mb-6 bg-brand/10 text-brand">
                  <Icon className="w-6 h-6">{FEATURE_ICONS[i % 4]}</Icon>
                </div>
                <Raw as="h3" className="text-xl font-bold mb-3" html={feature.title} />
                <Raw as="p" className="leading-relaxed text-zinc-600" html={feature.text} />
              </div>
            ))}
          </div>
        </div>

        {/* 4. Catalog showcase */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <div className="rounded-[2.5rem] p-10 sm:p-16 overflow-hidden relative bg-zinc-950 text-white">
            <div className="relative z-10 max-w-2xl">
              <Icon className="w-12 h-12 mb-6 sm:mb-8 text-brand">
                <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
                <path d="M12 22V12" />
                <path d="m3.3 7 8.7 5 8.7-5" />
              </Icon>
              <h2 className="text-4xl sm:text-5xl font-black mb-6 tracking-tight">{str(s, "catalog_heading")}</h2>
              <Raw as="p" className="text-xl leading-relaxed mb-8 sm:mb-10 text-zinc-300" html={str(s, "catalog_body")} />
              <a href={shopUrl} className="inline-flex items-center gap-3 font-bold uppercase tracking-widest text-sm px-6 py-3 rounded-full bg-white/10 hover:bg-brand transition-colors cursor-pointer">
                {str(s, "catalog_cta")}
                <Icon className="w-4 h-4">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </Icon>
              </a>
            </div>
            <div className="absolute top-0 right-0 w-[30rem] h-[30rem] bg-brand rounded-full blur-[120px] opacity-20 transform translate-x-1/4 -translate-y-1/4 pointer-events-none" aria-hidden="true"></div>
          </div>
        </div>

        {/* 5. Support + perks */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12 lg:gap-16 items-center">
            <div className="aspect-square p-6 sm:p-8 rounded-[2.5rem] border flex flex-col items-center justify-center text-center bg-zinc-50 border-zinc-200">
              <div className="j1-wiggle">
                <Icon className="w-16 h-16 sm:w-24 sm:h-24 text-brand mb-6 sm:mb-8">
                  <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" />
                  <path d="M21 16v2a4 4 0 0 1-4 4h-5" />
                </Icon>
              </div>
              <h3 className="text-3xl font-black mb-4 tracking-tight">{str(s, "support_heading")}</h3>
              <Raw as="p" className="text-lg leading-relaxed max-w-sm text-zinc-600" html={str(s, "support_body")} />
            </div>

            <div className="space-y-6 sm:space-y-8">
              <h2 className="text-4xl md:text-5xl font-black tracking-tight">{str(s, "perks_heading")}</h2>
              <div className="space-y-4 sm:space-y-6">
                {textLines(str(s, "perks")).map((perk, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-2xl hover:bg-zinc-100/70 transition-colors">
                    <Icon className="w-7 h-7 text-brand shrink-0 mt-0.5">
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </Icon>
                    <Raw as="p" className="text-xl font-medium text-zinc-800" html={perk} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 6. Reviews */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-10 sm:mb-16 tracking-tight">{str(s, "reviews_heading")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {textLines(str(s, "reviews")).map((review, i) => {
              const parts = pipeParts(review);
              return (
                <div key={i} className="p-6 sm:p-8 rounded-[2rem] border transition-transform hover:-translate-y-2 bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
                  <div className="flex text-rating mb-4 sm:mb-6">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <svg key={n} className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    ))}
                  </div>
                  <Raw as="h4" className="font-black text-xl mb-3" html={parts[0] ?? ""} />
                  <Raw as="p" className="text-base leading-relaxed mb-6 sm:mb-8 text-zinc-600" html={`"${parts[1] ?? ""}"`} />
                  <Raw className="text-xs font-black uppercase tracking-widest px-3 py-1 rounded-md bg-zinc-100 text-zinc-600" html={parts[2] ?? ""} />
                </div>
              );
            })}
          </div>
        </div>

        {/* 7. Payment methods */}
        <div className="mb-16 sm:mb-24 lg:mb-32">
          <div className="p-6 sm:p-10 md:p-16 rounded-[2.5rem] border text-center bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-6 sm:mb-8 bg-brand/10 text-brand">
              <Icon className="w-4 h-4">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </Icon>
              {str(s, "payments_badge")}
            </div>
            <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">{str(s, "payments_heading")}</h2>
            <Raw as="p" className="max-w-2xl mx-auto mb-8 sm:mb-12 text-xl leading-relaxed text-zinc-600" html={str(s, "payments_body")} />
            <div className="flex flex-wrap justify-center gap-3 sm:gap-6">
              {textLines(str(s, "payments")).map((payment, i) => (
                <div key={i} className="flex items-center gap-3 sm:gap-4 px-5 py-4 sm:px-8 sm:py-5 rounded-2xl border transition-all hover:scale-105 cursor-default bg-zinc-50 border-zinc-200 text-zinc-900">
                  <div className="text-zinc-500">
                    <Icon className="w-6 h-6">{PAYMENT_ICONS[i % 4]}</Icon>
                  </div>
                  <Raw className="font-bold text-lg" html={payment} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 8. Final CTA */}
        <div>
          <div className="p-8 sm:p-12 md:p-20 rounded-[2.5rem] text-center border relative overflow-hidden bg-brand/10 border-brand/20">
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">{str(s, "cta_heading")}</h2>
              <Raw as="p" className="max-w-2xl mx-auto mb-8 sm:mb-10 text-xl leading-relaxed text-zinc-700" html={str(s, "cta_body")} />
              <a href={shopUrl} className="px-10 py-5 rounded-full font-black uppercase tracking-widest text-sm transition-all inline-flex items-center justify-center gap-3 mx-auto hover:scale-105 shadow-xl cursor-pointer bg-brand text-white hover:bg-brand-dark shadow-brand/30">
                <Icon className="w-5 h-5">{SVG.cart}</Icon>
                {str(s, "cta_label")}
              </a>
            </div>
            <div className="absolute bottom-0 left-0 w-[40rem] h-[40rem] bg-brand rounded-full blur-[150px] opacity-10 transform -translate-x-1/2 translate-y-1/2 pointer-events-none" aria-hidden="true"></div>
          </div>
        </div>
      </div>
    </section>
  );
}

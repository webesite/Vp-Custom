import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { WholesaleIcon } from "./WholesaleIcon";
import { brandStyle } from "./WholesaleHero";

/** sections/wholesale-benefits.liquid */
export function WholesaleBenefits({ section }: SectionProps) {
  const s = section.settings;
  return (
    <section className="py-16 md:py-24 border-y transition-colors duration-500 relative bg-white border-zinc-200" style={brandStyle(str(s, "brand_color"))}>
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-zinc-500/10 to-transparent"></div>
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-20 space-y-3">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
          <div className="w-16 h-1 bg-gradient-to-r from-brand to-brand-dark mx-auto rounded-full"></div>
          <p className="text-xs sm:text-sm font-bold tracking-wide uppercase pt-2 text-zinc-400">{str(s, "subtitle")}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {orderedBlocks(section).map((b) => (
            <div key={b.id} className="ws-benefit-card group flex flex-col p-6 sm:p-8 rounded-[2rem] border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl bg-zinc-50/50 border-zinc-200/80 hover:bg-white hover:border-zinc-300/80">
              <div className="ws-ico w-14 h-14 rounded-2xl flex items-center justify-center mb-5 sm:mb-6 group-hover:scale-110 transition-transform duration-300">
                <WholesaleIcon icon={str(b.settings, "icon")} className="w-7 h-7" />
              </div>
              <h3 className="ws-benefit-title text-lg font-black tracking-tight mb-3 transition-colors duration-300 text-zinc-900">{str(b.settings, "title")}</h3>
              <p className="text-xs sm:text-sm leading-relaxed font-medium flex-1 text-zinc-500">{str(b.settings, "text")}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** sections/wholesale-compliance.liquid */
export function WholesaleCompliance({ section }: SectionProps) {
  const s = section.settings;
  return (
    <section className="py-16 md:py-24 border-y transition-colors duration-500 relative bg-zinc-100/50 border-zinc-200" style={brandStyle(str(s, "brand_color"))}>
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12 items-center">
          <div className="text-left">
            {str(s, "eyebrow") && <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md mb-6 inline-block bg-brand/10 text-brand">{str(s, "eyebrow")}</span>}
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-6 text-zinc-950">{str(s, "heading")}</h2>
            <p className="text-sm sm:text-base leading-relaxed mb-5 text-zinc-500">{str(s, "text")}</p>
            <p className="text-sm sm:text-base leading-relaxed text-zinc-500">{str(s, "text_2")}</p>
          </div>
          <div className="space-y-5">
            {orderedBlocks(section).map((b) => (
              <div key={b.id} className="p-6 rounded-2xl border flex items-start gap-4 transition-transform hover:scale-[1.01] bg-white border-zinc-200 shadow-sm">
                <div className="shrink-0 mt-0.5 text-brand">
                  <WholesaleIcon icon={str(b.settings, "icon")} className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-base sm:text-lg mb-1 text-zinc-950">{str(b.settings, "title")}</h4>
                  <p className="text-xs sm:text-sm text-zinc-500">{str(b.settings, "text")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** sections/wholesale-process.liquid */
export function WholesaleProcess({ section }: SectionProps) {
  const s = section.settings;
  return (
    <section className="py-16 md:py-24 transition-colors duration-500 relative bg-zinc-50" style={brandStyle(str(s, "brand_color"))}>
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="flex flex-col lg:flex-row gap-10 sm:gap-12 lg:gap-16 items-start">
          <div className="lg:w-1/3 text-left">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-5 text-zinc-950">{str(s, "heading")}</h2>
            <p className="text-sm sm:text-base font-medium leading-relaxed mb-8 text-zinc-500">{str(s, "intro")}</p>
            {str(s, "help_title") && (
              <div className="p-5 rounded-2xl border bg-brand/5 border-brand/20">
                <h4 className="font-black text-xs text-brand uppercase tracking-wider mb-2">{str(s, "help_title")}</h4>
                <p className="text-xs leading-relaxed text-zinc-600">{str(s, "help_text")}</p>
              </div>
            )}
          </div>
          <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 w-full">
            {orderedBlocks(section).map((b) => (
              <div key={b.id} className="p-6 sm:p-8 rounded-[2rem] border relative overflow-hidden transition-transform duration-300 hover:scale-[1.01] bg-white border-zinc-200 shadow-sm">
                <span className="text-[110px] font-black absolute -bottom-9 -right-5 select-none pointer-events-none opacity-5 leading-none text-zinc-900">{str(b.settings, "number")}</span>
                <h4 className="text-lg sm:text-xl font-black mb-3 relative z-10 text-zinc-950">
                  {`${str(b.settings, "number")}. ${str(b.settings, "title")}`}
                </h4>
                <p className="text-xs sm:text-sm leading-relaxed relative z-10 text-zinc-500">{str(b.settings, "text")}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** sections/wholesale-faq.liquid (native details/summary accordion) */
export function WholesaleFaq({ section }: SectionProps) {
  const s = section.settings;
  return (
    <section className="py-16 md:py-24 transition-colors duration-500 relative bg-white" style={brandStyle(str(s, "brand_color"))}>
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute bottom-[-20%] left-[-10%] w-[45vw] h-[45vw] rounded-full blur-[130px] opacity-15 bg-brand/30"></div>
      </div>
      <div className="max-w-4xl mx-auto px-6 sm:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16 space-y-3">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
          <div className="w-16 h-1 bg-gradient-to-r from-brand to-brand-dark mx-auto rounded-full"></div>
          <p className="text-xs sm:text-sm font-medium pt-2 text-zinc-500">{str(s, "subtitle")}</p>
        </div>
        <div className="space-y-4">
          {orderedBlocks(section).map((b) => (
            <details key={b.id} className="ws-faq border rounded-2xl overflow-hidden transition-all duration-300 bg-white hover:bg-zinc-50/50 border-zinc-200">
              <summary className="w-full flex items-center justify-between p-6 sm:p-7 text-left gap-4 cursor-pointer list-none">
                <span className="text-sm sm:text-base font-black tracking-tight text-zinc-800 pr-4">{str(b.settings, "question")}</span>
                <span className="ws-faq-icon shrink-0 p-1.5 rounded-full bg-zinc-100 text-zinc-800">
                  <svg className="ws-faq-plus w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                  <svg className="ws-faq-minus w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                  </svg>
                </span>
              </summary>
              <div className="ws-faq-answer px-6 sm:px-7 pb-7 -mt-1 text-xs sm:text-sm leading-relaxed font-medium text-zinc-500" dangerouslySetInnerHTML={{ __html: str(b.settings, "answer") }} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

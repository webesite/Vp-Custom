import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { WholesaleIcon } from "./WholesaleIcon";
import { WsCounter } from "./PageClient";

export const brandStyle = (color: string) => (color ? ({ ["--color-brand" as string]: color } as React.CSSProperties) : undefined);

/** sections/wholesale-hero.liquid */
export default function WholesaleHero({ section }: SectionProps) {
  const s = section.settings;
  const stats = [1, 2, 3].map((i) => ({
    number: str(s, `stat_${i}_number`),
    prefix: str(s, `stat_${i}_prefix`),
    suffix: str(s, `stat_${i}_suffix`),
    label: str(s, `stat_${i}_label`),
  }));
  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden transition-colors duration-700 bg-zinc-50 text-zinc-900" style={brandStyle(str(s, "brand_color"))}>
      {str(s, "watermark") && (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none font-black tracking-tighter hidden sm:block text-zinc-200/30"
          style={{ fontSize: "clamp(160px,22vw,380px)", lineHeight: 1 }}
          aria-hidden="true"
        >
          {str(s, "watermark")}
        </div>
      )}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,#00000002_1px,transparent_1px),linear-gradient(to_bottom,#00000002_1px,transparent_1px)] bg-[size:50px_50px] opacity-60"></div>
      <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-8 pt-32 pb-14 sm:pb-20 lg:pt-40 lg:pb-28">
        <div className="flex flex-col lg:flex-row items-center gap-10 sm:gap-16 lg:gap-20">
          <div className="flex-1 order-2 lg:order-1 text-center lg:text-left space-y-6 sm:space-y-8 max-w-3xl mx-auto lg:mx-0 min-w-0">
            {str(s, "badge") && (
              <div className="flex justify-center lg:justify-start">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black tracking-[0.2em] uppercase border backdrop-blur-md shadow-sm border-brand/20 bg-transparent text-brand">
                  <svg className="w-3.5 h-3.5 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
                    <path d="M20 2v4" />
                    <path d="M22 4h-4" />
                    <circle cx="4" cy="20" r="2" />
                  </svg>
                  {str(s, "badge")}
                </span>
              </div>
            )}
            <h1 className="text-[2.8rem] leading-[1.02] sm:text-[4.2rem] lg:text-[5rem] font-black tracking-tight text-zinc-950">
              {str(s, "heading")} <br />
              <span className="text-brand">{str(s, "heading_accent")}</span> <br />
              {str(s, "heading_line3")}
            </h1>
            <p className="text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl mx-auto lg:mx-0 text-zinc-500">{str(s, "subtitle")}</p>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-md mx-auto lg:mx-0 pt-2">
              {stats.map((st, i) => (
                <div key={i} className="p-3 rounded-2xl border text-center backdrop-blur-sm bg-white/80 border-zinc-200/60">
                  <WsCounter className="text-lg sm:text-xl font-black text-brand" target={st.number} prefix={st.prefix} suffix={st.suffix} />
                  <div className="text-[9px] uppercase font-black tracking-wider text-zinc-400">{st.label}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-4">
              <a href={str(s, "cta_primary_url") || "#apply"} className="group inline-flex items-center justify-center gap-2.5 px-9 py-4.5 rounded-full text-[11px] font-black uppercase tracking-widest transition-all active:scale-95 cursor-pointer relative overflow-hidden shadow-xl bg-zinc-950 text-white hover:bg-brand shadow-zinc-950/10">
                <span className="relative z-10 flex items-center gap-2">
                  {str(s, "cta_primary")}
                  <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </a>
              <a href={str(s, "cta_secondary_url") || "#catalog"} className="inline-flex items-center justify-center px-9 py-4.5 rounded-full text-[11px] font-black uppercase tracking-widest border transition-all active:scale-95 cursor-pointer border-zinc-200 text-zinc-700 hover:bg-zinc-100/50">
                {str(s, "cta_secondary")}
              </a>
            </div>
          </div>

          <div className="flex-1 order-1 lg:order-2 flex justify-center items-center relative w-full max-w-sm lg:max-w-md mx-auto">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[270px] h-[270px] sm:w-[350px] sm:h-[350px] rounded-full border border-dashed animate-spin-slow border-zinc-300/40"></div>
              <div className="absolute w-[200px] h-[200px] sm:w-[260px] sm:h-[260px] rounded-full border border-zinc-200/50"></div>
            </div>
            <div className="absolute w-[220px] h-[220px] sm:w-[320px] sm:h-[320px] rounded-full blur-[90px] opacity-25 bg-gradient-to-tr from-brand to-brand-dark"></div>
            <div className="relative z-10 w-[76px] h-[350px] flex items-center justify-center animate-bounce-slow">
              <div className="w-[36px] h-[310px] rounded-[4px] border relative overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.4)] bg-gradient-to-b from-zinc-200 via-zinc-300 to-zinc-400 border-zinc-400/40">
                <div className="w-full h-[18%] bg-zinc-950 rounded-t-[3px] border-b-[1.5px] border-black/80 flex items-center justify-center">
                  <div className="w-[12px] h-[22px] bg-amber-500/20 rounded-md border border-amber-600/30 flex items-center justify-center">
                    <div className="w-[4px] h-[10px] bg-amber-500/40 rounded-full"></div>
                  </div>
                </div>
                <div className="absolute top-[18%] left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-950 rotate-45 border-[1.5px] border-black/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-[8px] font-black tracking-[0.3em] rotate-90 select-none text-zinc-950/20">JUUL</div>
                <div className="absolute top-[45%] left-1/2 -translate-x-1/2 flex flex-col gap-1 items-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand shadow-brand/80 shadow-lg animate-pulse"></div>
                  <div className="w-1.5 h-1.5 rounded-full opacity-60 bg-brand"></div>
                  <div className="w-1.5 h-1.5 rounded-full opacity-35 bg-brand"></div>
                </div>
              </div>
              {str(s, "float_1_title") && (
                <div className="absolute -right-4 top-1/4 sm:-right-16 lg:-right-20 backdrop-blur-xl border px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl flex items-center gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.15)] hover:scale-105 transition-transform bg-white/80 border-zinc-200/60">
                  <div className="w-5 h-5 rounded-lg flex items-center justify-center bg-brand/10 text-brand shrink-0">
                    <WholesaleIcon icon="shield-check" className="w-3 h-3" />
                  </div>
                  <div className="flex flex-col text-left whitespace-nowrap">
                    <span className="text-[8px] sm:text-[9px] font-black tracking-wider uppercase">{str(s, "float_1_title")}</span>
                    <span className="text-[7px] sm:text-[8px] font-bold text-zinc-500">{str(s, "float_1_text")}</span>
                  </div>
                </div>
              )}
              {str(s, "float_2_title") && (
                <div className="absolute -left-4 bottom-1/4 sm:-left-16 lg:-left-20 backdrop-blur-xl border px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl flex items-center gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.15)] hover:scale-105 transition-transform bg-white/80 border-zinc-200/60">
                  <div className="w-5 h-5 rounded-lg flex items-center justify-center bg-brand/10 text-brand shrink-0">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
                    </svg>
                  </div>
                  <div className="flex flex-col text-left whitespace-nowrap">
                    <span className="text-[8px] sm:text-[9px] font-black tracking-wider uppercase">{str(s, "float_2_title")}</span>
                    <span className="text-[7px] sm:text-[8px] font-bold text-zinc-500">{str(s, "float_2_text")}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

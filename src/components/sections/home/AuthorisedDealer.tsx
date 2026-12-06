import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { RawSetting } from "@/components/ui/RichText";
import { findHomeSection } from "./home-sync";

/** sections/authorised-dealer.liquid */
export default async function AuthorisedDealer({ section }: SectionProps) {
  const s = section.settings;
  const homeSec = await findHomeSection(["authorisedDealer", "featuredBrand"]);
  const badge = homeSec?.fields.badge_text?.trim() || str(s, "badge");
  const heading1 = homeSec?.fields.title?.trim() || str(s, "heading_1");
  const intro = homeSec?.fields.subtitle?.trim() || str(s, "intro");
  return (
    <>
    <section className="py-14 sm:py-20 lg:py-28 border-b border-zinc-200 relative overflow-hidden bg-zinc-50">
      
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808005_1px,transparent_1px),linear-gradient(to_bottom,#80808005_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[400px] bg-brand/[0.02] blur-[150px] pointer-events-none rounded-full"></div>
    
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-10">
          <div className="lg:col-span-8 space-y-4 text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[9px] font-black uppercase tracking-[0.25em] bg-brand/10 border-brand/20 text-brand">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>
              <RawSetting html={badge} />
            </span>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-zinc-950">
              <RawSetting html={heading1} /> <br  />
              <span className="text-brand"><RawSetting html={str(s, "heading_2")} /></span>
            </h2>
            <p className="text-sm max-w-2xl mx-auto lg:mx-0 leading-relaxed text-zinc-500"><RawSetting html={intro} /></p>
          </div>
    
          <div className="lg:col-span-4 flex items-center justify-center lg:justify-end min-h-[220px] sm:min-h-[280px]">
            <div className="relative w-[220px] h-[220px] sm:w-[280px] sm:h-[280px] flex items-center justify-center lg:justify-end ad-float">
              <div className="absolute w-[190px] h-[190px] sm:w-[240px] sm:h-[240px] rounded-full border-2 border-dashed border-brand/20 ring-clockwise pointer-events-none left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 lg:left-auto lg:translate-x-0 lg:right-[15px]"></div>
              <div className="absolute w-[165px] h-[165px] sm:w-[210px] sm:h-[210px] rounded-full border border-dashed border-brand/10 ring-counter pointer-events-none left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 lg:left-auto lg:translate-x-0 lg:right-[30px]"></div>
    
              <div className="relative w-[150px] h-[176px] sm:w-[170px] sm:h-[200px] flex items-center justify-center filter drop-shadow-[0_15px_30px_rgba(0,0,0,0.5)] z-10 mr-0 lg:mr-[50px] transition-transform duration-300 hover:scale-105">
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 118" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="shieldBg" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1C2333"  />
                      <stop offset="100%" stopColor="#0B0F19"  />
                    </linearGradient>
                    <linearGradient id="emeraldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#34D399"  />
                      <stop offset="50%" stopColor="#10B981"  />
                      <stop offset="100%" stopColor="#059669"  />
                    </linearGradient>
                  </defs>
                  <path d="M50 3 L92 18 V55 C92 78.5 74 97.5 50 112 C26 97.5 8 78.5 8 55 V18 L50 3 Z" fill="url(#shieldBg)" stroke="url(#emeraldBorder)" strokeWidth="2.5"  />
                  <path d="M50 9 L86 22 V53 C86 73 71 89.5 50 102 C29 89.5 14 73 14 53 V22 L50 9 Z" stroke="url(#emeraldBorder)" strokeWidth="0.8" strokeOpacity="0.5" strokeDasharray="3 3"  />
                </svg>
                <div className="relative z-10 flex flex-col items-center text-center p-3">
                  <svg className="w-8 h-8 text-brand mb-1.5 animate-pulse" style={{ filter: "drop-shadow(0 2px 8px color-mix(in srgb, var(--color-brand) 40%, transparent))" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>
                  <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.22em] text-brand leading-none">OFFICIAL</span>
                  <span className="text-[10px] sm:text-[11.5px] font-black uppercase tracking-[0.12em] text-white mt-1 leading-none">{str(s, "shield_label", "JUUL")}</span>
                  <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.22em] text-brand mt-1 leading-none">GUARANTEE</span>
                  <div className="w-7 h-px bg-brand/30 my-1.5"></div>
                  <span className="text-[6.5px] sm:text-[7.5px] font-mono tracking-widest text-zinc-400 uppercase">ESTD 2021</span>
                </div>
              </div>
            </div>
          </div>
        </div>
    
        <div className="w-full h-px mb-10 sm:mb-16 bg-zinc-200"></div>
    
        
        <div className="w-full flex flex-col gap-6 text-left">
          
          <div className="flex flex-col p-6 sm:p-8 rounded-[24px] border transition-all duration-300 group cursor-default hover:-translate-y-1.5 bg-white border-zinc-200/80 shadow-md hover:shadow-lg hover:border-brand/20">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300 bg-brand/10 border-brand/20 text-brand group-hover:bg-brand group-hover:text-white group-hover:border-brand">
                <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-[360deg]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>
              </div>
              <div>
                <h3 className="text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-brand"><RawSetting html={str(s, "card_1_title")} /></h3>
                <p className="text-[10px] text-zinc-400 mt-0.5"><RawSetting html={str(s, "card_1_subtitle")} /></p>
              </div>
            </div>
            <div className="text-sm leading-relaxed font-light text-zinc-500 rte"><RawSetting html={str(s, "card_1_body")} /></div>
          </div>
    
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            <div className="flex flex-col p-6 sm:p-8 rounded-[24px] border transition-all duration-300 group cursor-default hover:-translate-y-1.5 bg-white border-zinc-200/80 shadow-md hover:shadow-lg hover:border-brand/20">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300 bg-brand/10 border-brand/20 text-brand group-hover:bg-brand group-hover:text-white group-hover:border-brand">
                  <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-brand"><RawSetting html={str(s, "card_2_title")} /></h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5"><RawSetting html={str(s, "card_2_subtitle")} /></p>
                </div>
              </div>
              <div className="text-sm leading-relaxed font-light text-zinc-500 rte"><RawSetting html={str(s, "card_2_body")} /></div>
            </div>
    
            <div className="flex flex-col p-6 sm:p-8 rounded-[24px] border transition-all duration-300 group cursor-default hover:-translate-y-1.5 bg-white border-zinc-200/80 shadow-md hover:shadow-lg hover:border-brand/20">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300 bg-brand/10 border-brand/20 text-brand group-hover:bg-brand group-hover:text-white group-hover:border-brand">
                  <svg className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" /></svg>
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-brand"><RawSetting html={str(s, "card_3_title")} /></h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5"><RawSetting html={str(s, "card_3_subtitle")} /></p>
                </div>
              </div>
              <div className="text-sm leading-relaxed font-light text-zinc-500 rte"><RawSetting html={str(s, "card_3_body")} /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}

import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { RawSetting } from "@/components/ui/RichText";
import { findHomeSection } from "./home-sync";

const ICONS = [
  <svg className="hiw-icon w-6 h-6" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2" /><line x1="12" y1="18" x2="12.01" y2="18" /></svg>,
  <svg className="hiw-icon w-6 h-6" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" /></svg>,
  <svg className="hiw-icon w-6 h-6" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.8 19.6A2 2 0 1 0 14 16H2" /><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /><path d="M9.8 4.4A2 2 0 1 1 11 8H2" /></svg>,
];

/** sections/how-it-works.liquid */
export default async function HowItWorks({ section }: SectionProps) {
  const s = section.settings;
  const homeSec = await findHomeSection(["howItWorks", "terea"]);
  const eyebrow = homeSec?.fields.badge_text?.trim() || str(s, "eyebrow");
  const heading = homeSec?.fields.title?.trim() || str(s, "heading");
  const subheading = homeSec?.fields.subtitle?.trim() || str(s, "subheading");
  return (
    <section className="py-12 sm:py-16 lg:py-24 border-b border-zinc-200/80 bg-zinc-50 relative overflow-hidden">
      
      <div className="absolute top-1/4 left-1/4 w-[280px] h-[280px] sm:w-[500px] sm:h-[500px] pointer-events-none rounded-full" style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-brand) 3%, transparent) 0%, transparent 70%)" }}></div>
      <div className="absolute bottom-1/4 right-1/4 w-[280px] h-[280px] sm:w-[500px] sm:h-[500px] pointer-events-none rounded-full" style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-brand) 2%, transparent) 0%, transparent 70%)" }}></div>
    
      <div className="max-w-7xl mx-auto px-6 text-center relative z-10">
        
        <div className="space-y-3.5 mb-10 sm:mb-20">
          <span className="text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full border bg-brand/5 border-brand/20 text-brand">
            <RawSetting html={eyebrow} />
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight pt-3 text-zinc-950">
            <RawSetting html={heading} />
          </h2>
          <p className="text-sm max-w-md mx-auto font-medium leading-relaxed text-zinc-600">
            <RawSetting html={subheading} />
          </p>
        </div>
    
        
        <div className="relative">
          
          <div className="hidden md:block absolute top-[52px] left-[16%] right-[16%] h-[2px] pointer-events-none z-0">
            <div className="w-full h-full border-t-2 border-dashed border-zinc-200"></div>
          </div>
    
          <div className="hiw-grid grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
            {[1, 2, 3].map((i) => (
              <div key={i} className="hiw-card group flex flex-col rounded-3xl p-6 sm:p-8 border text-left relative overflow-hidden transition-all duration-500 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.015)]">
                <span className="hiw-num absolute -right-4 -top-8 text-6xl sm:text-8xl font-black opacity-[0.03] select-none transition-all duration-500 text-zinc-950">
                  {str(s, `step_${i}_number`)}
                </span>
                <span className="hiw-badge inline-block text-[9px] uppercase font-black tracking-[0.2em] px-3 py-1 rounded-full mb-6 border transition-all duration-500">
                  Step {str(s, `step_${i}_number`)}
                </span>
                <div className="hiw-icobox p-3.5 rounded-2xl border w-fit mb-6 transition-all duration-500 bg-zinc-50 border-zinc-200 text-zinc-700">
                  {ICONS[i - 1]}
                </div>
                <h3 className="hiw-title text-lg font-black mb-2.5 transition-colors duration-300 text-zinc-950">
                  <RawSetting html={str(s, `step_${i}_title`)} />
                </h3>
                <p className="text-xs sm:text-[13px] font-semibold leading-relaxed transition-colors duration-300 text-zinc-500 group-hover:text-zinc-700">
                  <RawSetting html={str(s, `step_${i}_desc`)} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";
import { RawSetting } from "@/components/ui/RichText";
import { findHomeSection } from "./home-sync";

/** sections/features.liquid */
export default async function Features({ section }: SectionProps) {
  const s = section.settings;
  const [homeSec, site] = await Promise.all([
    findHomeSection(["features"]),
    getSiteSettings().catch(() => null),
  ]);
  const feat = site?.home?.features ?? [];
  const f = (i: number) => ({
    title: feat[i]?.title?.trim() || str(s, `feature_${i + 1}_title`),
    desc: feat[i]?.desc?.trim() || str(s, `feature_${i + 1}_desc`),
  });
  const eyebrow = homeSec?.fields.badge_text?.trim() || str(s, "eyebrow");
  const heading = homeSec?.fields.title?.trim() || str(s, "heading");
  const subheading = homeSec?.fields.subtitle?.trim() || str(s, "subheading");
  return (
    <>
    <section id="features" className="py-12 sm:py-16 lg:py-24 transition-colors duration-500 relative overflow-hidden bg-white">
      
      <div
        className="absolute right-0 bottom-0 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-success) 3%, transparent) 0%, transparent 70%)" }}
      ></div>
    
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-success">
            <RawSetting html={eyebrow} />
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-zinc-950">
            <RawSetting html={heading} />
          </h2>
          <p className="font-light text-zinc-500">
            <RawSetting html={subheading} />
          </p>
        </div>
    
        <div className="feat-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          <div className="feat-card p-8 rounded-3xl border transition duration-300 flex flex-col gap-6 md:min-h-72 bg-zinc-50 border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
            <div className="space-y-4">
              <div className="feat-ico w-12 h-12 rounded-2xl flex items-center justify-center border bg-white border-zinc-200 shadow-sm">
                <svg className="feat-icon w-6 h-6 text-zinc-950" width="24" height="24" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-zinc-800"><RawSetting html={f(0).title} /></h3>
              <p className="text-xs sm:text-sm font-light leading-relaxed text-zinc-500">
                <RawSetting html={f(0).desc} />
              </p>
            </div>
          </div>
    
          
          <div className="feat-card p-8 rounded-3xl border transition duration-300 flex flex-col gap-6 md:min-h-72 bg-zinc-50 border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
            <div className="space-y-4">
              <div className="feat-ico w-12 h-12 rounded-2xl flex items-center justify-center border bg-white border-zinc-200 shadow-sm">
                <svg className="feat-icon w-6 h-6 text-zinc-950" width="24" height="24" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                  <path d="M15 18H9" />
                  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                  <circle cx="17" cy="18" r="2" />
                  <circle cx="7" cy="18" r="2" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-zinc-800"><RawSetting html={f(1).title} /></h3>
              <p className="text-xs sm:text-sm font-light leading-relaxed text-zinc-500">
                <RawSetting html={f(1).desc} />
              </p>
            </div>
          </div>
    
          
          <div className="feat-card p-8 rounded-3xl border transition duration-300 flex flex-col gap-6 md:min-h-72 bg-zinc-50 border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
            <div className="space-y-4">
              <div className="feat-ico w-12 h-12 rounded-2xl flex items-center justify-center border bg-white border-zinc-200 shadow-sm">
                <svg className="feat-icon w-6 h-6 text-zinc-950" width="24" height="24" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="m16 11 2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-zinc-800"><RawSetting html={f(2).title} /></h3>
              <p className="text-xs sm:text-sm font-light leading-relaxed text-zinc-500">
                <RawSetting html={f(2).desc} />
              </p>
            </div>
          </div>
    
          
          <div className="feat-card p-8 rounded-3xl border transition duration-300 flex flex-col gap-6 md:min-h-72 bg-zinc-50 border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
            <div className="space-y-4">
              <div className="feat-ico w-12 h-12 rounded-2xl flex items-center justify-center border bg-white border-zinc-200 shadow-sm">
                <svg className="feat-icon w-6 h-6 text-zinc-950" width="24" height="24" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
                  <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-zinc-800"><RawSetting html={str(s, "feature_4_title")} /></h3>
              <p className="text-xs sm:text-sm font-light leading-relaxed text-zinc-500">
                <RawSetting html={str(s, "feature_4_desc")} />
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}

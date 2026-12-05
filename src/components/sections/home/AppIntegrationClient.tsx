"use client";

import { useEffect, useRef, useState } from "react";

// Per-feature design (icon, phone screen, accent) baked into sections/app-integration.liquid
const FEATURES = [
  { screen: 0, color: "var(--color-brand)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <path d="m7 7 10 10-5 5V2l5 5L7 17" /> </svg> },
  { screen: 1, color: "var(--color-brand)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <path d="M3 3v16a2 2 0 0 0 2 2h16" /> <path d="M18 17V9" /> <path d="M13 17V5" /> <path d="M8 17v-3" /> </svg> },
  { screen: 2, color: "var(--color-success)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /> <path d="M7 11V7a5 5 0 0 1 10 0v4" /> </svg> },
  { screen: 0, color: "var(--color-brand)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <rect width="16" height="10" x="2" y="7" rx="2" ry="2" /> <line x1="22" x2="22" y1="11" y2="13" /> <line x1="6" x2="6" y1="11" y2="13" /> <line x1="10" x2="10" y1="11" y2="13" /> <line x1="14" x2="14" y1="11" y2="13" /> </svg> },
  { screen: 1, color: "var(--color-brand)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <path d="M10.268 21a2 2 0 0 0 3.464 0" /> <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /> </svg> },
  { screen: 2, color: "var(--color-success)", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"> <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /> </svg> },
];

type Text = {
  eyebrow: string; heading: string; headingAccent: string; subheading: string; activeBadge: string; downloadTitle: string; downloadDesc: string;
  googlePlayUrl: string; googlePlayEyebrow: string; googlePlayLabel: string; webAppUrl: string; webAppEyebrow: string; webAppLabel: string;
};

export function AppIntegrationClient({ sectionId, text, screens, features }: { sectionId: string; text: Text; screens: { label: string; src: string; srcSet?: string }[]; features: { title: string; desc: string }[] }) {
  const [feature, setFeature] = useState(0);
  const [screen, setScreen] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      if (paused.current) return;
      setFeature((f) => {
        const next = (f + 1) % FEATURES.length;
        setScreen(FEATURES[next].screen);
        return next;
      });
    }, 3500);
    return () => clearInterval(id);
  }, []);

  const color = FEATURES[feature].color;

  return (
    <section id={`app-integration-${sectionId}`} data-app-integration className="py-20 sm:py-28 transition-colors duration-500 overflow-hidden relative bg-zinc-50">
      <div className="app-glow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[140px] pointer-events-none opacity-[0.04]" data-app-glow style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, transition: "background 0.8s ease" }}></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full border border-zinc-200 bg-white/50 backdrop-blur-sm shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" style={{ color: "#3b82f6" }} aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" /></svg>
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-700">{text.eyebrow}</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-zinc-950">
            {text.heading} <br className="hidden sm:block" />
            <span className="inline-block pr-1 text-transparent bg-clip-text bg-gradient-to-r from-zinc-900 to-zinc-600">{text.headingAccent}</span>
          </h2>
          <p className="text-xs sm:text-sm max-w-2xl mx-auto font-light leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: text.subheading }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center" data-app-grid onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
          <div className="lg:col-span-5 flex flex-col items-center gap-6">
            <div className="relative">
              <div className="absolute inset-0 w-full h-full rounded-full blur-[60px] opacity-15 transition-all duration-700 pointer-events-none" data-app-aura style={{ backgroundColor: color }}></div>
              <div className="relative w-[250px] sm:w-[270px] aspect-[9/19] rounded-[48px] p-2.5 shadow-2xl border transition-colors duration-500 bg-zinc-950 border-zinc-800 shadow-zinc-950/20">
                <div className="absolute top-4 left-1/2 -translate-x-1/2 w-20 h-5 bg-zinc-950 rounded-full z-30 flex items-center justify-between px-2">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "rgba(30, 58, 138, 0.5)" }}></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-900/80 border border-zinc-800"></div>
                </div>
                <div className="absolute top-10 left-6 right-6 z-20 flex justify-between items-center text-[9px] font-bold text-white/95 px-1 font-sans">
                  <span>9:41</span>
                  <div className="flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5" aria-hidden="true"><path d="M2 20h.01" /><path d="M7 20v-4" /><path d="M12 20v-8" /><path d="M17 20V8" /><path d="M22 4v16" /></svg>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5" aria-hidden="true"><path d="M12 20h.01" /><path d="M2 8.82a15 15 0 0 1 20 0" /><path d="M5 12.859a10 10 0 0 1 14 0" /><path d="M8.5 16.429a5 5 0 0 1 7 0" /></svg>
                    <div className="w-4 h-2 border border-white/70 rounded-sm p-0.5 flex items-center"><div className="w-full h-full bg-white rounded-2xs"></div></div>
                  </div>
                </div>
                <div className="w-full h-full rounded-[38px] overflow-hidden relative bg-zinc-950 border border-black/40">
                  {screens.map((sc, i) => (
                    <div key={i} className={`app-screen relative w-full h-full${screen === i ? "" : " hidden"}`} data-app-screen={i}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sc.src} srcSet={sc.srcSet} sizes={sc.srcSet ? "270px" : undefined} alt={sc.label} className="absolute inset-0 w-full h-full object-cover" loading="lazy" width="540" height="1140" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2 p-1.5 rounded-full border border-zinc-200 bg-white/50">
              {screens.map((sc, i) => (
                <button
                  key={i}
                  type="button"
                  data-app-tab={i}
                  onClick={() => {
                    paused.current = true;
                    setScreen(i);
                    const f = FEATURES.findIndex((x) => x.screen === i);
                    if (f >= 0) setFeature(f);
                  }}
                  className={`app-tab px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${screen === i ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-900"}`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FEATURES.map((f, i) => {
              const on = feature === i;
              // The first card ships with "active" utility classes that the theme JS never removes.
              const base = i === 0 ? "bg-white border-zinc-300 shadow-md shadow-zinc-100 scale-[1.02]" : "bg-transparent";
              return (
                <button
                  key={i}
                  type="button"
                  data-app-feature
                  data-feature-index={i}
                  data-feature-screen={f.screen}
                  data-feature-color={f.color}
                  onClick={() => {
                    paused.current = true;
                    setFeature(i);
                    setScreen(f.screen);
                  }}
                  className={`app-feature p-5 rounded-2xl border cursor-pointer text-left transition-all duration-300 relative group overflow-hidden ${base}${on ? " is-active" : " border-zinc-200/60 hover:bg-white/40 hover:border-zinc-200"}`}
                  style={{ ["--feat-color" as string]: f.color, borderColor: on ? "var(--feat-color)" : undefined }}
                >
                  <div className="app-feature__overlay absolute inset-0 pointer-events-none" style={{ backgroundColor: "var(--feat-color)", opacity: on ? 0.03 : 0 }}></div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="app-feature__icon w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300" style={{ backgroundColor: on ? "color-mix(in srgb, var(--feat-color) 8%, transparent)" : "#f4f4f5", color: "var(--feat-color)" }}>
                      {f.icon}
                    </div>
                    <span className={`app-feature__badge text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full${on ? "" : " hidden"}`} style={{ backgroundColor: "color-mix(in srgb, var(--feat-color) 8%, transparent)", color: "var(--feat-color)" }}>
                      {text.activeBadge}
                    </span>
                  </div>
                  <h3 className={`app-feature__title text-sm font-black mb-1.5 transition-colors ${on ? "text-zinc-950" : "text-zinc-800"}`}>{features[i]?.title}</h3>
                  <p className="text-xs font-light leading-relaxed min-h-[48px] text-zinc-600" dangerouslySetInnerHTML={{ __html: features[i]?.desc ?? "" }} />
                  <div className={`app-feature__line h-[1px] absolute bottom-0 left-5 right-5 transition-transform duration-500 ${on ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"}`} style={{ background: "linear-gradient(to right, transparent, var(--feat-color), transparent)" }}></div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 sm:mt-16 pt-6 sm:pt-10 border-t border-zinc-200 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 animate-pulse" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .962 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.962 0z" /></svg>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-zinc-950">{text.downloadTitle}</h4>
              <p className="text-[10px] sm:text-xs font-light text-zinc-600">{text.downloadDesc}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href={text.googlePlayUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all duration-300 hover:scale-[1.03] cursor-pointer shadow-sm bg-zinc-950 border-zinc-900 text-white hover:bg-zinc-800 shadow-zinc-950/10 no-underline">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.18 23.76c.32.18.68.24 1.06.14l12.65-7.31-2.75-2.75-10.96 9.92zM.5 1.4C.19 1.76 0 2.28 0 2.96v18.08c0 .68.19 1.2.5 1.56l.08.08 10.13-10.13v-.24L.58 1.32.5 1.4zM20.1 10.23l-2.62-1.51-3.08 3.08 3.08 3.08 2.64-1.53c.75-.43.75-1.13-.02-1.56v-.06zM4.24.1L16.88 7.41l-2.75 2.75L4.16.24c.02 0 .05-.09.08-.14z" /></svg>
              <div className="text-left leading-none">
                <p className="text-[9px] sm:text-[7px] uppercase tracking-widest opacity-70 mb-0.5">{text.googlePlayEyebrow}</p>
                <p className="text-xs font-black">{text.googlePlayLabel}</p>
              </div>
            </a>
            <a href={text.webAppUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all duration-300 hover:scale-[1.03] cursor-pointer shadow-sm bg-white border-zinc-200 text-zinc-950 hover:bg-zinc-50 no-underline">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.17.67-2.88 1.49-.62.71-1.16 1.85-1.01 2.96 1.07.08 2.21-.57 2.9-1.39z" /></svg>
              <div className="text-left leading-none">
                <p className="text-[9px] sm:text-[7px] uppercase tracking-widest opacity-70 mb-0.5">{text.webAppEyebrow}</p>
                <p className="text-xs font-black">{text.webAppLabel}</p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

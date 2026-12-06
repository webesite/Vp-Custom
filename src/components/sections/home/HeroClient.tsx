"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type HeroSlide = {
  id: string; badge: string; title: string; subtitle: string; accent: string; desc: string;
  cta: string; ctaUrl: string; finish: string; specs: { label: string; value: string }[];
  /** Product photo shown instead of the drawn device (already a resolved URL). */
  image?: string;
};

const FINISHES: Record<string, { front: string; back: string; side: string }> = {
  graphite: { front: "linear-gradient(160deg,#27272a,#09090b)", back: "linear-gradient(160deg,#18181b,#27272a)", side: "#09090b" },
  silver: { front: "linear-gradient(160deg,#d4d4d8,#71717a)", back: "linear-gradient(160deg,#a1a1aa,#d4d4d8)", side: "#71717a" },
  gold: { front: "linear-gradient(160deg,#fcd34d,#b45309)", back: "linear-gradient(160deg,#d97706,#fbbf24)", side: "#92400e" },
};

const VAPOR = [
  { s: 20, l: "10%", d: "6s", delay: "0s", drift: "15px" },
  { s: 30, l: "25%", d: "7.5s", delay: "1.2s", drift: "-23px" },
  { s: 40, l: "40%", d: "9s", delay: "2.4s", drift: "31px" },
  { s: 50, l: "55%", d: "10.5s", delay: "3.6s", drift: "-39px" },
  { s: 60, l: "70%", d: "12s", delay: "4.8s", drift: "47px" },
];

const Sparkle = () => (
  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .962 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.962 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" /></svg>
);

export function HeroClient({ sectionId, slides, autoplay, interval, fullLabel, fullUrl, backgroundWord = "" }: { sectionId: string; slides: HeroSlide[]; autoplay: boolean; interval: number; fullLabel: string; fullUrl: string; backgroundWord?: string }) {
  const total = slides.length;
  const [cur, setCur] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const restart = useCallback(() => {
    clearInterval(timer.current);
    if (autoplay && total > 1) timer.current = setInterval(() => setCur((c) => (c + 1) % total), interval);
  }, [autoplay, total, interval]);

  useEffect(() => {
    restart();
    return () => clearInterval(timer.current);
  }, [restart]);

  if (!total) return null;
  const go = (i: number) => {
    setCur(((i % total) + total) % total);
    restart();
  };
  const active = slides[cur];
  const finish = FINISHES[active.finish] || FINISHES.graphite;
  const accent = active.accent || "#EF4444";
  const specCard = "flex flex-col items-center justify-center text-center max-w-[92px] sm:max-w-none mx-auto sm:mx-0 px-1 sm:px-5 py-2 sm:py-4 rounded-xl sm:rounded-2xl backdrop-blur-xl border transition-transform duration-500 will-change-transform bg-white/70 border-white shadow-[0_8px_30px_rgba(0,0,0,0.06)]";

  return (
    <section id={`hero-${sectionId}`} className="hero-3d relative min-h-[100svh] flex items-center overflow-hidden transition-colors duration-700 bg-zinc-50 text-zinc-900">
      <div className="hidden md:block absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {VAPOR.map((v, i) => (
          <div
            key={i}
            className="hero-vapor absolute rounded-full"
            style={{ width: v.s, height: v.s, left: v.l, bottom: "-5%", background: "radial-gradient(circle,#a1a1aa 0%,transparent 70%)", animation: `vaporRise ${v.d} ease-out infinite`, animationDelay: v.delay, ["--v-op" as string]: "0.08", ["--v-drift" as string]: v.drift, willChange: "transform,opacity" }}
          ></div>
        ))}
      </div>

      {backgroundWord && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none font-black tracking-tighter hidden sm:block text-zinc-200/30" style={{ fontSize: "clamp(160px,22vw,380px)", lineHeight: 1, whiteSpace: "nowrap" }} aria-hidden="true">
          {backgroundWord}
        </div>
      )}

      <div
        className="hero-glow-orb absolute top-1/4 left-1/2 -translate-x-1/2 w-[280px] h-[280px] sm:w-[700px] sm:h-[700px] rounded-full pointer-events-none transition-colors duration-1000 will-change-transform"
        style={{ background: "radial-gradient(circle,color-mix(in srgb, var(--color-brand) 6%, transparent) 0%,transparent 60%)", animation: "glowPulse 6s ease-in-out infinite" }}
      ></div>

      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,#00000004_1px,transparent_1px),linear-gradient(to_bottom,#00000004_1px,transparent_1px)] bg-[size:40px_40px] opacity-40"></div>

      <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-28 sm:pt-32 pb-10 sm:pb-14">
        <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-14">
          <div className="flex-1 text-center lg:text-left order-2 lg:order-1 min-w-0">
            <div className="hero-copy relative">
              {slides.map((b, i) => {
                const H = i === 0 ? "h1" : "h2";
                return (
                  <div key={b.id} className={`hero-slide-copy space-y-5${i === cur ? " is-active" : ""}`} data-slide={i} data-finish={b.finish} data-accent={b.accent}>
                    <div className="flex justify-center lg:justify-start">
                      <span
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black tracking-[0.2em] uppercase border backdrop-blur-sm"
                        style={{ ["--badge-color" as string]: b.accent, borderColor: "color-mix(in srgb, var(--badge-color) 20%, transparent)", color: "var(--badge-color)", backgroundColor: "color-mix(in srgb, var(--badge-color) 3%, transparent)" }}
                      >
                        <Sparkle />
                        {b.badge}
                      </span>
                    </div>
                    <H className="text-[2.8rem] leading-[1.02] sm:text-[3.8rem] lg:text-[4.8rem] font-black tracking-tight text-zinc-950 font-outfit">
                      {b.title}
                      <span className="block mt-1">
                        <span className="transition-colors duration-700" style={{ color: b.accent }}>{b.subtitle}</span>
                      </span>
                    </H>
                    <p className="text-sm sm:text-[15px] leading-relaxed max-w-lg mx-auto lg:mx-0 text-zinc-500" dangerouslySetInnerHTML={{ __html: b.desc }} />
                    <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full sm:max-w-md mx-auto lg:mx-0">
                      <Link href={b.ctaUrl} className="group flex w-full sm:flex-1 sm:basis-0 items-center justify-center gap-2.5 px-6 py-4 rounded-full text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-all active:scale-95 cursor-pointer relative overflow-hidden bg-zinc-950 hover:bg-brand text-white">
                        <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent"></span>
                        <span className="relative z-10 flex items-center gap-2">
                          {b.cta}
                          <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                        </span>
                      </Link>
                      <Link href={fullUrl} className="flex w-full sm:flex-1 sm:basis-0 items-center justify-center px-6 py-4 rounded-full text-[11px] font-black uppercase tracking-widest whitespace-nowrap border transition-all active:scale-95 cursor-pointer border-zinc-200 text-zinc-700 hover:bg-brand hover:border-brand hover:text-white">
                        {fullLabel}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {total > 1 && (
              <div className="flex items-center gap-3 sm:gap-4 justify-center lg:justify-start pt-8">
                <button type="button" onClick={() => go(cur - 1)} className="hero-prev p-3.5 sm:p-2 rounded-full transition-colors active:scale-95 hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700" aria-label="Previous slide">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
                </button>
                <div className="flex items-center gap-2">
                  {slides.map((b, i) => (
                    <button key={b.id} type="button" onClick={() => go(i)} className={`hero-indicator relative py-3 sm:py-2 cursor-pointer focus:outline-none group${i === cur ? " is-active" : ""}`} data-index={i} aria-label={`Slide ${i + 1}`}>
                      <div className={i === cur ? "hero-bar h-[3px] rounded-full transition-all duration-500 w-10 sm:w-12" : "hero-bar h-[3px] rounded-full transition-all duration-500 w-4 sm:w-5 bg-zinc-300 group-hover:bg-zinc-400"}></div>
                    </button>
                  ))}
                </div>
                <span className="text-[9px] sm:text-[10px] font-mono tracking-wider text-zinc-400">
                  0<span className="hero-counter">{cur + 1}</span>
                  <span className="mx-1 opacity-40">/</span>
                  {total < 10 ? "0" : ""}
                  {total}
                </span>
                <button type="button" onClick={() => go(cur + 1)} className="hero-next p-3.5 sm:p-2 rounded-full transition-colors active:scale-95 hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700" aria-label="Next slide">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center order-1 lg:order-2 relative min-w-0 max-w-sm lg:max-w-none mx-auto w-full">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="hero-ring-outer w-[220px] h-[220px] sm:w-[340px] sm:h-[340px] rounded-full border transition-all duration-700" style={{ borderColor: `color-mix(in srgb, ${accent} 8%, transparent)` }}></div>
              <div className="hero-ring-inner absolute w-[160px] h-[160px] sm:w-[250px] sm:h-[250px] rounded-full border transition-all duration-700" style={{ borderColor: `color-mix(in srgb, ${accent} 5%, transparent)` }}></div>
            </div>

            <div className="absolute inset-0 flex items-center justify-center w-full h-full pointer-events-none z-20">
              {slides.map((b, i) => (
                <div key={b.id} className={`hero-specs grid grid-cols-2 gap-x-20 sm:gap-x-32 lg:gap-x-80 gap-y-10 sm:gap-y-32 lg:gap-y-60 w-full max-w-[340px] sm:max-w-[520px] lg:max-w-[700px] px-4${i === cur ? " is-active" : ""}`} data-slide={i}>
                  {b.specs.map((sp, j) => (
                    <div key={j} className={specCard}>
                      <span className="text-[6px] sm:text-[9px] uppercase tracking-widest font-black flex items-center justify-center gap-1 sm:gap-1.5 mb-0.5 sm:mb-1 text-zinc-500">
                        <span className="hero-dot w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full shadow-sm" style={{ backgroundColor: "var(--color-brand)", boxShadow: "0 0 6px var(--color-brand)" }}></span>
                        {sp.label}
                      </span>
                      <span className="text-[9px] sm:text-xs lg:text-sm tracking-wide font-extrabold whitespace-normal sm:whitespace-nowrap text-zinc-950">{sp.value}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {active.image ? (
              <div className="relative z-10 flex items-center justify-center pointer-events-none" style={{ width: "min(78vw, 420px)", height: "min(78vw, 420px)" }}>
                <div className="hero-halo absolute left-1/2 top-1/2 rounded-full pointer-events-none" style={{ width: "90%", height: "90%", background: `radial-gradient(circle,${accent} 0%,transparent 65%)`, opacity: 0.22, transform: "translate(-50%,-50%)", filter: "blur(10px)" }}></div>
                {slides.map((b, i) =>
                  b.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={b.id}
                      src={b.image}
                      alt={b.title}
                      width={840}
                      height={840}
                      loading={i === 0 ? "eager" : "lazy"}
                      style={{ position: "absolute", inset: "6%", width: "88%", height: "88%", objectFit: "contain", borderRadius: "2rem", background: "#fff", padding: "6%", boxShadow: "0 30px 60px rgba(9,9,11,0.18)", opacity: i === cur ? 1 : 0, transform: i === cur ? "rotate(-4deg) scale(1)" : "rotate(-10deg) scale(0.92)", transition: "opacity .7s ease, transform .9s cubic-bezier(.2,.8,.2,1)" }}
                    />
                  ) : null,
                )}
              </div>
            ) : (
            <div className="relative z-10 w-[44px] h-[340px] flex items-center justify-center pointer-events-none will-change-transform scale-[0.85] sm:scale-[1.15] lg:scale-[1.35]" style={{ perspective: "1200px" }}>
              <div className="hero-halo absolute left-1/2 top-1/2 w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] rounded-full transition-colors duration-700 pointer-events-none" style={{ background: `radial-gradient(circle,${accent} 0%,transparent 65%)`, opacity: 0.2, transform: "translate(-50%,-50%) translateZ(-40px)", filter: "blur(10px)" }}></div>
              <div className="absolute top-[102%] left-1/2 -translate-x-1/2 w-[54px] h-[24px] rounded-[50%]" style={{ background: "rgba(0,0,0,0.15)", boxShadow: "0 0 15px 5px rgba(0,0,0,0.1)", transform: "translateY(40px) rotateX(90deg)", filter: "blur(4px)" }}></div>

              <div className="absolute inset-0 w-full h-full" style={{ transformStyle: "preserve-3d", animation: "spin3D 14s linear infinite" }}>
                <div className="absolute inset-0 flex flex-col items-center shadow-2xl" style={{ transform: "translateZ(8px)", backfaceVisibility: "hidden" }}>
                  <div className="w-full h-[15%] bg-zinc-900 relative rounded-t-[2px] border-b-[1.5px] border-black/60 shadow-[inset_0_2px_4px_rgba(255,255,255,0.05)]">
                    <div className="absolute -top-1 w-[45%] left-1/2 -translate-x-1/2 h-1.5 bg-zinc-900 rounded-t-[4px]"></div>
                  </div>
                  <div className="hero-device-front w-full flex-1 relative rounded-b-[2px] overflow-hidden shadow-[inset_0_0_12px_rgba(0,0,0,0.3)]" style={{ background: finish.front }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-zinc-900 rotate-45 border-[1.5px] border-black/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                    <div className="hero-led absolute top-[35%] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent, boxShadow: `0 0 12px ${accent},0 0 20px ${accent}`, animation: "ledPulse 2s ease-in-out infinite" }}></div>
                  </div>
                </div>

                <div className="absolute inset-0 flex flex-col items-center" style={{ transform: "rotateY(180deg) translateZ(8px)", backfaceVisibility: "hidden" }}>
                  <div className="w-full h-[15%] bg-zinc-950 relative rounded-t-[2px] border-b-[1.5px] border-black/60 shadow-[inset_0_2px_4px_rgba(255,255,255,0.02)]"></div>
                  <div className="hero-device-back w-full flex-1 relative rounded-b-[2px] shadow-[inset_0_0_12px_rgba(0,0,0,0.3)]" style={{ background: finish.back }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-zinc-950 rotate-45 border-[1.5px] border-black/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                  </div>
                </div>

                {[{ t: "rotateY(-90deg) translateZ(22px)", f: "brightness(0.65)", b: "border-r" }, { t: "rotateY(90deg) translateZ(22px)", f: "brightness(0.4)", b: "border-l" }].map((face, i) => (
                  <div key={i} className="absolute h-full w-[16px] left-1/2 -translate-x-1/2 flex flex-col items-center shadow-2xl" style={{ transform: face.t, filter: face.f }}>
                    <div className={`w-full h-[15%] bg-zinc-950 relative rounded-t-[2px] ${face.b} border-black/30 shadow-[inset_0_2px_4px_rgba(255,255,255,0.02)]`}>
                      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[2.5px] h-[10px] bg-amber-500/60 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                    </div>
                    <div className="hero-device-side w-full flex-1 rounded-b-[2px] shadow-[inset_0_0_8px_rgba(0,0,0,0.4)]" style={{ background: finish.side }}></div>
                  </div>
                ))}
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

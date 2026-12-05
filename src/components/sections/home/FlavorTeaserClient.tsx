"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Flavor = {
  device: "juul2" | "juul1"; accent: string; gradient: string; title: string; badge: string; slogan: string;
  desc: string; strength: string; pack: string; url: string;
};

const ROTATE_MS = 5000;

export function FlavorTeaserClient(p: {
  sectionId: string; eyebrow: string; heading: string; subheading: string; tabJuul2: string; tabJuul1: string;
  cta: string; labelNicotine: string; labelPack: string; juul2: Flavor[]; juul1: Flavor[];
}) {
  const [device, setDevice] = useState<"juul2" | "juul1">(p.juul2.length > 0 ? "juul2" : "juul1");
  const [active, setActive] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const paused = useRef(false);
  const lists = { juul2: p.juul2, juul1: p.juul1 };
  const count = lists[device].length;

  useEffect(() => {
    if (count < 2) return;
    const id = setInterval(() => {
      if (!paused.current) setActive((a) => (a + 1) % count);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [device, count, epoch]); // restarted on every tab/flavor click, like start()

  const select = (d: "juul2" | "juul1", i: number) => {
    setDevice(d);
    setActive(i);
    setEpoch((e) => e + 1);
  };
  const cur = lists[device][active];

  return (
    <section id={`flavor-teaser-${p.sectionId}`} className="py-12 sm:py-16 lg:py-24 border-y transition-colors duration-500 relative overflow-hidden bg-zinc-50 border-zinc-200/80" data-flavor-teaser>
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute -top-40 -left-40 w-[280px] h-[280px] sm:w-[600px] sm:h-[600px] rounded-full transition-colors duration-1000" data-flavor-glow style={{ background: `radial-gradient(circle, ${cur?.accent ?? "#06B6D4"} 0%, transparent 60%)` }}></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10 w-full">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 text-center lg:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{p.eyebrow}</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-zinc-950">{p.heading}</h2>
            <p className="text-sm pt-2 text-zinc-500" dangerouslySetInnerHTML={{ __html: p.subheading }} />
          </div>

          {p.juul2.length > 0 && p.juul1.length > 0 && (
            <div className="flex items-center gap-2 p-1.5 rounded-2xl border bg-zinc-200/50 border-zinc-200">
              {(["juul2", "juul1"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  data-device-tab={d}
                  onClick={() => select(d, 0)}
                  className={`flex-1 py-2.5 px-2 text-xs sm:text-sm font-black uppercase tracking-wide sm:tracking-widest rounded-xl transition-all ${device === d ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
                >
                  {d === "juul2" ? p.tabJuul2 : p.tabJuul1}
                </button>
              ))}
            </div>
          )}

          {(["juul2", "juul1"] as const).map((d) => (
            <div
              key={d}
              className={`${device === d ? "flex" : "hidden"} flex-col gap-3 pt-4 max-h-[360px] sm:max-h-[280px] overflow-y-auto scrollbar-hide pr-2`}
              data-flavor-list={d}
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              onMouseEnter={() => (paused.current = true)}
              onMouseLeave={() => (paused.current = false)}
            >
              {lists[d].map((f, i) => {
                const on = device === d && active === i;
                return (
                  <button
                    key={i}
                    type="button"
                    data-flavor-trigger
                    data-device={d}
                    data-index={i}
                    data-accent={f.accent}
                    onClick={() => select(d, i)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all duration-300 flex items-center justify-between cursor-pointer ${on ? "bg-white border-zinc-200 shadow-[0_8px_30px_rgba(0,0,0,0.04)]" : "bg-transparent border-transparent opacity-55 hover:opacity-90"}`}
                  >
                    <div>
                      <p className="text-xs uppercase tracking-widest font-bold mb-1 text-zinc-400">0{i + 1}</p>
                      <p className="text-lg font-black text-zinc-800">{f.title}</p>
                    </div>
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: f.accent }}></div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 min-h-0 sm:h-[460px] flex items-center">
          {(["juul2", "juul1"] as const).flatMap((d) =>
            lists[d].map((f, i) => (
              <div
                key={`${d}-${i}`}
                data-flavor-card
                data-device={d}
                data-index={i}
                className={`w-full h-auto min-h-0 sm:h-full sm:min-h-0 p-8 sm:p-12 rounded-3xl bg-gradient-to-br ${f.gradient} ${device === d && active === i ? "flex flex-col" : "flex-col hidden"} justify-between shadow-2xl relative overflow-hidden border border-zinc-200/10`}
              >
                <div className="absolute inset-0 bg-black/10 pointer-events-none"></div>
                <div className="space-y-4 relative z-10 text-left">
                  <span className="inline-block bg-white/10 border border-white/20 backdrop-blur-md text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full text-white">{f.badge}</span>
                  <h3 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">{f.title}</h3>
                  <p className="text-base sm:text-lg font-medium text-white/85 italic leading-snug">&quot;{f.slogan}&quot;</p>
                  <p className="text-xs sm:text-sm text-zinc-100/80 leading-relaxed font-light max-w-xl" dangerouslySetInnerHTML={{ __html: f.desc }} />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-white/10 relative z-10 text-left">
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-[10px] text-zinc-300 uppercase tracking-widest font-bold">{p.labelNicotine}</p>
                      <p className="text-sm font-black text-white">{f.strength}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-300 uppercase tracking-widest font-bold">{p.labelPack}</p>
                      <p className="text-sm font-black text-white">{f.pack}</p>
                    </div>
                  </div>
                  <Link href={f.url} className="bg-white text-black hover:bg-brand hover:text-white transition-all duration-300 text-xs uppercase tracking-widest font-bold px-6 py-4 rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-md w-full sm:w-auto no-underline">
                    {p.cta}
                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                  </Link>
                </div>
              </div>
            )),
          )}
        </div>
      </div>
    </section>
  );
}

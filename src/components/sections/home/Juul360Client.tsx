"use client";

import { useEffect, useRef, useState } from "react";

// Swatches + spec icons are part of the theme's design (hardcoded in the liquid file)
const COLORS = [
  { name: "Mint", color: "#10B981" },
  { name: "Mango", color: "#F59E0B" },
  { name: "Tobacco", color: "#78716C" },
  { name: "Menthol", color: "#06B6D4" },
];
const ICONS = [
  <svg className="w-5 h-5" style={{ color: "#34d399" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" /><line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" /><line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="14" x2="23" y2="14" /><line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="14" x2="4" y2="14" /></svg>,
  <svg className="w-5 h-5" style={{ color: "var(--color-rating)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" /></svg>,
  <svg className="w-5 h-5" style={{ color: "#60a5fa" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>,
  <svg className="w-5 h-5" style={{ color: "#f472b6" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /></svg>,
];

const specIndex = (r: number) => (r >= 315 || r < 45 ? 0 : r < 135 ? 1 : r < 225 ? 2 : 3);

export function Juul360Client({ sectionId, text, specs, image = "", imageAlt = "" }: { sectionId: string; text: { canvasLabel: string; eyebrow: string; heading: string; subheading: string; colorLabel: string }; specs: { title: string; desc: string }[]; image?: string; imageAlt?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const device = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const spin = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const st = useRef({ rotation: 0, zoom: 1, auto: true, dragging: false, lastX: 0 });
  const [auto, setAuto] = useState(true);
  const [color, setColor] = useState("#10B981");
  const [zoom, setZoom] = useState(1);
  const [spec, setSpec] = useState(0);

  const render = () => {
    const r = st.current.rotation;
    if (box.current) box.current.style.transform = `rotateY(${r}deg)`;
    if (readout.current) readout.current.textContent = String(Math.round(r));
    if (spin.current) spin.current.value = String(r);
    setSpec(specIndex(r));
  };

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      if (st.current.auto) {
        st.current.rotation = (st.current.rotation + 1.2) % 360;
        render();
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  const setSpin = (on: boolean) => {
    st.current.auto = on;
    setAuto(on);
  };

  return (
    <section id={`viewer-${sectionId}`} data-juul360 className="py-12 sm:py-16 lg:py-24 border-b border-zinc-200/80 bg-white relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-full bg-zinc-200"></div>
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-full h-[1px] bg-zinc-200"></div>
      </div>
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative min-h-[500px]">
          <div className="text-center space-y-1 mb-4">
            <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-zinc-400">{text.canvasLabel}</span>
            <p className="text-xs font-mono font-bold text-zinc-950">ROTATION_Y: <span ref={readout} data-j360-readout>0</span>°</p>
          </div>
          <div
            ref={card}
            data-j360-card
            className="w-full max-w-sm h-[420px] sm:h-[460px] border rounded-[36px] flex items-center justify-center relative overflow-hidden cursor-grab active:cursor-grabbing bg-zinc-50 border-zinc-200"
            style={{ perspective: "1000px", touchAction: "pan-y" }}
            onPointerDown={(e) => {
              st.current.dragging = true;
              st.current.lastX = e.clientX;
              setSpin(false);
              card.current?.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!st.current.dragging) return;
              const delta = (e.clientX - st.current.lastX) * 0.8;
              st.current.lastX = e.clientX;
              let r = (st.current.rotation - delta) % 360;
              if (r < 0) r += 360;
              st.current.rotation = r;
              render();
            }}
            onPointerUp={() => (st.current.dragging = false)}
            onPointerCancel={() => (st.current.dragging = false)}
          >
            <div data-j360-glow className="absolute w-56 h-56 rounded-full blur-3xl opacity-25 transition-all duration-500" style={{ backgroundColor: color }}></div>
            <span className="absolute bottom-4 text-[9px] uppercase font-bold tracking-widest text-zinc-500 flex items-center gap-1.5 animate-pulse select-none">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
              Click &amp; Drag Left-Right to Spin
            </span>
            {image ? (
            /* Product photo on a spinning card: the front shows the photo, the back shows it mirrored */
            <div ref={device} data-j360-device className="relative flex items-center justify-center pointer-events-none transition-all duration-75" style={{ width: 280, height: 340, transformStyle: "preserve-3d", perspective: "1200px", transform: `scale(${zoom})` }}>
              <div className="absolute left-1/2 -translate-x-1/2 rounded-[50%]" style={{ top: "100%", width: 180, height: 24, background: "rgba(0,0,0,0.12)", filter: "blur(8px)" }}></div>
              <div ref={box} data-j360-box className="absolute inset-0 w-full h-full" style={{ transformStyle: "preserve-3d", transform: "rotateY(0deg)" }}>
                {[0, 180].map((deg) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={deg}
                    src={image}
                    alt={deg ? "" : imageAlt}
                    aria-hidden={deg ? true : undefined}
                    draggable={false}
                    width={840}
                    height={840}
                    loading="lazy"
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: deg ? "rotateY(180deg) scaleX(-1)" : "translateZ(1px)", mixBlendMode: "multiply", filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.18))" }}
                  />
                ))}
              </div>
            </div>
            ) : (
            <div ref={device} data-j360-device className="relative w-[44px] h-[340px] flex items-center justify-center pointer-events-none transition-all duration-75" style={{ transformStyle: "preserve-3d", perspective: "1200px", transform: `scale(${zoom})` }}>
              <div className="absolute top-[102%] left-1/2 -translate-x-1/2 w-[54px] h-[24px] rounded-[50%]" style={{ background: "rgba(0,0,0,0.15)", boxShadow: "0 0 15px 5px rgba(0,0,0,0.1)", transform: "translateY(10px) rotateX(90deg)", filter: "blur(4px)" }}></div>
              <div ref={box} data-j360-box className="absolute inset-0 w-full h-full" style={{ transformStyle: "preserve-3d", transform: "rotateY(0deg)" }}>
                <div className="absolute inset-0 flex flex-col items-center shadow-2xl backface-hidden" style={{ transform: "translateZ(8px)" }}>
                  <div className="w-full h-[15%] bg-zinc-900 relative rounded-t-[2px] border-b-[1.5px] border-black/60 shadow-[inset_0_2px_4px_rgba(255,255,255,0.05)]">
                    <div className="absolute -top-1 w-[45%] left-1/2 -translate-x-1/2 h-1.5 bg-zinc-900 rounded-t-[4px]"></div>
                  </div>
                  <div className="w-full flex-1 relative rounded-b-[2px] overflow-hidden shadow-[inset_0_0_12px_rgba(0,0,0,0.3)]" style={{ background: "linear-gradient(160deg, #d4d4d8, #71717a)" }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-zinc-900 rotate-45 border-[1.5px] border-black/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                    <div data-j360-led className="absolute top-[35%] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}, 0 0 20px ${color}` }}></div>
                  </div>
                </div>
                <div className="absolute inset-0 flex flex-col items-center backface-hidden" style={{ transform: "rotateY(180deg) translateZ(8px)" }}>
                  <div className="w-full h-[15%] bg-zinc-950 relative rounded-t-[2px] border-b-[1.5px] border-black/60 shadow-[inset_0_2px_4px_rgba(255,255,255,0.02)]"></div>
                  <div className="w-full flex-1 relative rounded-b-[2px] shadow-[inset_0_0_12px_rgba(0,0,0,0.3)]" style={{ background: "linear-gradient(160deg, #a1a1aa, #d4d4d8)" }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-zinc-950 rotate-45 border-[1.5px] border-black/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                  </div>
                </div>
                {[{ t: "rotateY(-90deg) translateZ(22px)", f: "brightness(0.65)", b: "border-r" }, { t: "rotateY(90deg) translateZ(22px)", f: "brightness(0.4)", b: "border-l" }].map((face, i) => (
                  <div key={i} className="absolute h-full w-[16px] left-1/2 -translate-x-1/2 flex flex-col items-center shadow-2xl" style={{ transform: face.t, filter: face.f }}>
                    <div className={`w-full h-[15%] bg-zinc-950 relative rounded-t-[2px] ${face.b} border-black/30 shadow-[inset_0_2px_4px_rgba(255,255,255,0.02)]`}>
                      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[2.5px] h-[10px] bg-amber-500/60 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"></div>
                    </div>
                    <div className="w-full flex-1 rounded-b-[2px] shadow-[inset_0_0_8px_rgba(0,0,0,0.4)]" style={{ background: "#71717a" }}></div>
                  </div>
                ))}
              </div>
            </div>
            )}
          </div>
          <div className="w-full max-w-sm mt-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <button type="button" onClick={() => setSpin(!auto)} className="p-3 rounded-full border transition-all cursor-pointer bg-white border-zinc-200 text-zinc-900 hover:bg-zinc-50" aria-label="Play/pause spin">
                <svg className={`w-4 h-4${auto ? "" : " hidden"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                <svg className={`w-4 h-4${auto ? " hidden" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              </button>
              <div className="flex-1 flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-widest min-w-[32px] text-right text-zinc-500">Spin:</span>
                <input
                  ref={spin}
                  type="range"
                  min="0"
                  max="360"
                  defaultValue="0"
                  aria-label="Spin control"
                  onInput={(e) => {
                    setSpin(false);
                    st.current.rotation = Number((e.target as HTMLInputElement).value);
                    render();
                  }}
                  className="w-full h-1 rounded-full cursor-pointer appearance-none bg-zinc-200"
                  style={{ accentColor: color }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 pl-14">
              <div className="flex-1 flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-widest min-w-[32px] text-right text-zinc-500">Zoom:</span>
                <input type="range" min="1.0" max="3.0" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom control" className="w-full h-1 rounded-full cursor-pointer appearance-none bg-zinc-200" style={{ accentColor: color }} />
                <span className="text-[10px] font-mono font-bold tracking-wider min-w-[30px] text-zinc-900">{zoom.toFixed(1)}x</span>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 space-y-8 text-left">
          <div className="space-y-3 text-center lg:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{text.eyebrow}</span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{text.heading}</h2>
            <p className="text-sm font-light leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: text.subheading }} />
          </div>
          <div className="space-y-3">
            <h3 className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">{text.colorLabel}</h3>
            <div className="flex gap-3">
              {COLORS.map((c) => (
                <button key={c.color} type="button" onClick={() => setColor(c.color)} aria-label={c.name} className="w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all hover:scale-105 cursor-pointer" style={{ borderColor: color === c.color ? c.color : "transparent", padding: "2px" }}>
                  <span className="w-full h-full rounded-full block" style={{ backgroundColor: c.color }}></span>
                </button>
              ))}
            </div>
          </div>
          <div className="j360-specs p-6 border rounded-3xl bg-zinc-50 border-zinc-200">
            {specs.map((sp, i) => (
              <div key={i} data-j360-spec={i} className={`j360-spec${spec === i ? " is-active" : ""}`}>
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-2xl border bg-white border-zinc-200">{ICONS[i]}</div>
                  <h4 className="text-base font-black text-zinc-950">{sp.title}</h4>
                </div>
                <p className="text-xs sm:text-sm font-light leading-relaxed text-zinc-500" dangerouslySetInnerHTML={{ __html: sp.desc }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

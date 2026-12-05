"use client";

import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** flash-deals countdown: fixed target (shop timezone) or a rolling N-hour window. */
export function Countdown({
  targetMs,
  hours,
  initialSeconds,
  labels,
  timerLabel,
}: {
  targetMs: number | null;
  hours: number;
  initialSeconds: number;
  labels: { d: string; h: string; m: string; s: string };
  timerLabel: string;
}) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const target = targetMs ?? Date.now() + (hours || 12) * 3600 * 1000;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setEnded(true);
        clearInterval(id);
        return;
      }
      setRemaining(Math.floor(diff / 1000));
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [targetMs, hours]);

  const d = Math.floor(remaining / 86400);
  const h = Math.floor((remaining % 86400) / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  const box = "w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg tabular-nums overflow-hidden relative bg-zinc-950 text-white";
  const lbl = "text-[8px] uppercase tracking-widest font-bold text-zinc-400";
  const sep = "text-lg font-black mb-5 text-zinc-300";
  return (
    <div className="flex-shrink-0 max-sm:self-center px-5 py-4 rounded-3xl border flex flex-col items-center gap-3 bg-zinc-50 border-zinc-200" data-flash-timer hidden={ended}>
      <div className="flex items-center gap-1.5">
        <svg className="w-3.5 h-3.5 text-brand animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="10" y1="2" x2="14" y2="2" />
          <line x1="12" y1="14" x2="15" y2="11" />
          <circle cx="12" cy="14" r="8" />
        </svg>
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{timerLabel}</span>
      </div>
      <div className="flex items-end gap-2" data-flash-countdown>
        <div className="flex flex-col items-center gap-1" hidden={d === 0}>
          <div className={box}><span data-unit="d">{pad(d)}</span></div>
          <span className={lbl}>{labels.d}</span>
        </div>
        <span className={sep} hidden={d === 0}>:</span>
        <div className="flex flex-col items-center gap-1">
          <div className={box}><span data-unit="h">{pad(h)}</span></div>
          <span className={lbl}>{labels.h}</span>
        </div>
        <span className={sep}>:</span>
        <div className="flex flex-col items-center gap-1">
          <div className={box}><span data-unit="m">{pad(m)}</span></div>
          <span className={lbl}>{labels.m}</span>
        </div>
        <span className={sep}>:</span>
        <div className="flex flex-col items-center gap-1">
          <div className={box}><span data-unit="s">{pad(s)}</span></div>
          <span className={lbl}>{labels.s}</span>
        </div>
      </div>
    </div>
  );
}

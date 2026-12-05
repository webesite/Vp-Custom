"use client";

import { useEffect, useRef, useState } from "react";

/** Adds `is-in-view` once the section scrolls in (star reveal). */
export function HappyClientsRoot({ id, children }: { id: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) return setInView(true);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (setInView(true), io.disconnect())),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} id={id} data-happy-clients className={`py-12 sm:py-16 lg:py-24 overflow-hidden bg-zinc-50${inView ? " is-in-view" : ""}`}>
      {children}
    </section>
  );
}

function formatCount(raw: string, current: number) {
  const m = raw.match(/[\d.]+/);
  if (!m || m.index === undefined) return raw;
  const numStr = m[0];
  const prefix = raw.slice(0, m.index);
  const suffix = raw.slice(m.index + numStr.length);
  if (numStr.includes(".")) return prefix + current.toFixed(1) + suffix;
  return prefix + Math.round(current).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + suffix;
}

/** Stat value that counts up when it enters the viewport. */
export function HcCounter({ raw }: { raw: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState(raw);
  useEffect(() => {
    const el = ref.current;
    const m = raw.match(/[\d.]+/);
    if (!el || !m || !("IntersectionObserver" in window)) return;
    const end = parseFloat(m[0]);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        let start: number | null = null;
        const step = (ts: number) => {
          if (start === null) start = ts;
          const p = Math.min((ts - start) / 1500, 1);
          setText(p < 1 ? formatCount(raw, p * end) : raw);
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [raw]);
  return (
    <p ref={ref} className="text-lg sm:text-xl font-black tabular-nums text-zinc-950" data-hc-counter={raw}>
      {text}
    </p>
  );
}

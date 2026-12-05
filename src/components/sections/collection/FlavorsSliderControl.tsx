"use client";

import { useEffect, useRef } from "react";

/** JS of juul1-flavors.liquid: ±320px arrows and mobile position dots. */
export function FlavorsSliderControl() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest("[data-j1-flavors]");
    const track = root?.querySelector<HTMLElement>("[data-j1f-track]");
    if (!root || !track) return;
    const ac = new AbortController();
    root.querySelector("[data-j1f-prev]")?.addEventListener("click", () => track.scrollBy({ left: -320, behavior: "smooth" }), { signal: ac.signal });
    root.querySelector("[data-j1f-next]")?.addEventListener("click", () => track.scrollBy({ left: 320, behavior: "smooth" }), { signal: ac.signal });
    const dots = Array.from(root.querySelectorAll("[data-j1f-dot]"));
    if (dots.length) {
      const update = () => {
        const w = track.scrollWidth / dots.length;
        const idx = Math.max(0, Math.min(dots.length - 1, Math.round(track.scrollLeft / w)));
        dots.forEach((d, i) => {
          d.classList.toggle("bg-zinc-900", i === idx);
          d.classList.toggle("bg-zinc-300", i !== idx);
        });
      };
      track.addEventListener("scroll", () => requestAnimationFrame(update), { signal: ac.signal });
      update();
    }
    return () => ac.abort();
  }, []);
  return <span ref={ref} hidden />;
}

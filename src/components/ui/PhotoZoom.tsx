"use client";

import { useEffect } from "react";

/** Site-wide hover zoom: tells product photos (cards + product page) where the mouse is, so CSS can magnify around it. Mouse devices only. */
export function PhotoZoom() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const box = (e.target as HTMLElement | null)?.closest?.(".vp-bsx-card__media, .vp-pd__main") as HTMLElement | null;
      if (!box) return;
      const r = box.getBoundingClientRect();
      box.style.setProperty("--zx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      box.style.setProperty("--zy", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}

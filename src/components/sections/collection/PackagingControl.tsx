"use client";

import { useEffect, useRef } from "react";

/** JS of juul1-packaging.liquid: old/new toggle + flip arrows. */
export function PackagingControl() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-juul1-packaging]");
    if (!root) return;
    const ac = new AbortController();
    const tabs = root.querySelectorAll<HTMLElement>("[data-j1-pack]");
    const panels = root.querySelectorAll<HTMLElement>("[data-j1-panel]");
    const images = root.querySelectorAll<HTMLElement>("[data-j1-img]");
    let current = "old";
    const set = (target: string) => {
      current = target;
      root.classList.toggle("is-new", target === "new");
      tabs.forEach((t) => t.classList.toggle("is-active", t.getAttribute("data-j1-pack") === target));
      panels.forEach((p) => (p.hidden = p.getAttribute("data-j1-panel") !== target));
      images.forEach((i) => (i.hidden = i.getAttribute("data-j1-img") !== target));
    };
    tabs.forEach((t) => t.addEventListener("click", () => set(t.getAttribute("data-j1-pack")!), { signal: ac.signal }));
    root.querySelectorAll("[data-j1-pack-flip]").forEach((b) => b.addEventListener("click", () => set(current === "old" ? "new" : "old"), { signal: ac.signal }));
    return () => ac.abort();
  }, []);
  return <span ref={ref} hidden />;
}

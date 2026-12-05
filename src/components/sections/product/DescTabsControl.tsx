"use client";

import { useEffect, useRef } from "react";

/** Tab switching of juul1-product-description.liquid (`[data-j1-tab]` → `[data-j1-panel]`). */
export function DescTabsControl() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest("[data-j1-richdesc]");
    if (!root) return;
    const ac = new AbortController();
    const tabs = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-tab]"));
    const panels = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-panel]"));
    tabs.forEach((tab) =>
      tab.addEventListener(
        "click",
        () => {
          const target = tab.getAttribute("data-j1-tab");
          tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
          panels.forEach((p) => (p.hidden = p.getAttribute("data-j1-panel") !== target));
        },
        { signal: ac.signal },
      ),
    );
    return () => ac.abort();
  }, []);
  return <span ref={ref} hidden />;
}

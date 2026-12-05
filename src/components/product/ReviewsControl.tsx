"use client";

import { useEffect, useRef } from "react";

/** Star-filter tabs + one-shot "Helpful" counters (collection-reviews / product reviews JS). */
export function ReviewsControl({ root, filterAttr }: { root: string; filterAttr: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current?.closest(root);
    if (!el) return;
    const ac = new AbortController();
    const tabs = Array.from(el.querySelectorAll<HTMLElement>(`[${filterAttr}]`));
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-j1-review]"));
    tabs.forEach((tab) =>
      tab.addEventListener(
        "click",
        () => {
          const filter = tab.getAttribute(filterAttr);
          tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
          cards.forEach((c) => (c.style.display = filter === "all" || c.getAttribute("data-rating") === filter ? "" : "none"));
        },
        { signal: ac.signal },
      ),
    );
    el.querySelectorAll<HTMLElement>("[data-j1-helpful]").forEach((btn) => {
      let counted = false;
      btn.addEventListener(
        "click",
        () => {
          if (counted) return;
          counted = true;
          const c = btn.querySelector("[data-j1-helpful-count]");
          if (c) c.textContent = String((parseInt(c.textContent || "0", 10) || 0) + 1);
        },
        { signal: ac.signal },
      );
    });
    return () => ac.abort();
  }, [root, filterAttr]);
  return <span ref={ref} hidden />;
}

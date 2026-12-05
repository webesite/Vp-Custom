"use client";

import { useEffect, useRef } from "react";

/**
 * Type-tab filtering from juul1/juul2-collection-grid.liquid. The cards are
 * server-rendered; this mounts inside the section and wires the tabs exactly
 * like the theme script (show/hide cards, update the item count).
 */
export function GridFilter() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest("[data-juul1-grid]");
    if (!root) return;
    const tabs = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-filter]"));
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-card]"));
    const count = root.querySelector("[data-j1-count]");
    const handlers = tabs.map((tab) => {
      const h = () => {
        const filter = tab.getAttribute("data-j1-filter");
        let visible = 0;
        tabs.forEach((t) => t.classList.remove("is-active"));
        tab.classList.add("is-active");
        cards.forEach((card) => {
          const match = filter === "all" || card.getAttribute("data-j1-type") === filter;
          card.style.display = match ? "" : "none";
          if (match) visible++;
        });
        if (count) count.textContent = String(visible);
      };
      tab.addEventListener("click", h);
      return h;
    });
    return () => tabs.forEach((t, i) => t.removeEventListener("click", handlers[i]));
  }, []);
  return <span ref={ref} hidden />;
}

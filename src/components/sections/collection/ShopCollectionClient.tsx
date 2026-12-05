"use client";

import { useEffect, useRef } from "react";

type Suggest = { terms: string; products: { url: string; title: string; type: string; image: string | null; price: string }[] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** sections/predictive-search.liquid markup (rendered client-side from /api/predictive-search). */
function resultsHtml(r: Suggest): string {
  if (!r.products.length) return `<p class="p-4 text-center text-xs font-bold text-zinc-500">No results for &ldquo;${esc(r.terms)}&rdquo;</p>`;
  const items = r.products
    .map(
      (p) => `<li role="option"><a href="${esc(p.url)}" class="flex items-center gap-3 p-3 transition-colors hover:bg-zinc-50"><span class="w-12 h-12 rounded-xl border border-zinc-100 bg-zinc-50 flex items-center justify-center overflow-hidden shrink-0">${
        p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" class="w-full h-full object-contain p-1">` : ""
      }</span><span class="flex-1 min-w-0 text-left"><span class="block text-xs font-bold text-zinc-900 line-clamp-1">${esc(p.title)}</span>${
        p.type ? `<span class="block text-[9px] uppercase font-bold tracking-wider text-zinc-400 mt-0.5">${esc(p.type)}</span>` : ""
      }</span><span class="text-xs font-black text-zinc-950 whitespace-nowrap">${esc(p.price)}</span></a></li>`,
    )
    .join("");
  return `<ul class="divide-y divide-zinc-100" role="listbox">${items}</ul><a href="/search?q=${encodeURIComponent(r.terms)}&type=product" class="block p-3 text-center text-[10px] uppercase tracking-widest font-black border-t border-zinc-100 text-zinc-500 transition-colors hover:bg-success hover:text-white">View all results for &ldquo;${esc(r.terms)}&rdquo;</a>`;
}

/** Behaviour of the `{% javascript %}` block in sections/collection.liquid. */
export function ShopCollectionClient() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-shop-collection]");
    if (!root) return;
    const ac = new AbortController();
    const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, ev: K | string, fn: (e: Event) => void) => el.addEventListener(ev, fn, { signal: ac.signal });

    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-shop-card]"));
    const versionButtons = Array.from(root.querySelectorAll<HTMLElement>("[data-shop-version]"));
    const categoryButtons = Array.from(root.querySelectorAll<HTMLElement>("[data-shop-category]"));
    const countEl = root.querySelector("[data-shop-count]");
    const emptyEl = root.querySelector("[data-shop-empty]");
    const paginationEl = root.querySelector("[data-shop-pagination]");
    const resetButton = root.querySelector("[data-shop-reset]");
    const state = { version: "all", category: "all" };

    const apply = () => {
      let visible = 0;
      cards.forEach((card) => {
        const show = (state.version === "all" || card.dataset.version === state.version) && (state.category === "all" || card.dataset.type === state.category);
        card.classList.toggle("hidden", !show);
        if (show) visible++;
      });
      if (countEl) countEl.textContent = String(visible);
      emptyEl?.classList.toggle("hidden", visible > 0);
      paginationEl?.classList.toggle("hidden", state.version !== "all" || state.category !== "all");
    };
    const setActive = (buttons: HTMLElement[], btn: HTMLElement) => buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
    versionButtons.forEach((btn) => on(btn, "click", () => { state.version = btn.dataset.shopVersion!; setActive(versionButtons, btn); apply(); }));
    categoryButtons.forEach((btn) => on(btn, "click", () => { state.category = btn.dataset.shopCategory!; setActive(categoryButtons, btn); apply(); }));
    if (resetButton) on(resetButton, "click", () => { state.version = "all"; state.category = "all"; setActive(versionButtons, versionButtons[0]); setActive(categoryButtons, categoryButtons[0]); apply(); });

    // Predictive search
    const input = root.querySelector<HTMLInputElement>("[data-shop-search]");
    const panel = root.querySelector<HTMLElement>("[data-shop-suggest]");
    if (input && panel) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let reqId = 0;
      const close = () => { panel.classList.add("hidden"); input.setAttribute("aria-expanded", "false"); };
      const open = () => { if (panel.innerHTML.trim() !== "") { panel.classList.remove("hidden"); input.setAttribute("aria-expanded", "true"); } };
      const fetchSuggest = (q: string) => {
        const id = ++reqId;
        fetch(`/api/predictive-search?q=${encodeURIComponent(q)}&limit=8`)
          .then((r) => r.json() as Promise<Suggest>)
          .then((r) => { if (id !== reqId) return; panel.innerHTML = resultsHtml(r); open(); })
          .catch(close);
      };
      on(input, "input", () => {
        const q = input.value.trim();
        clearTimeout(timer);
        if (!q) { reqId++; panel.innerHTML = ""; close(); return; }
        timer = setTimeout(() => fetchSuggest(q), 250);
      });
      on(input, "focus", open);
      on(input, "keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") close(); });
      on(document, "click", (e) => { if (!input.closest("[data-shop-search-form]")!.contains(e.target as Node)) close(); });
    }
    return () => ac.abort();
  }, []);
  return <span ref={ref} hidden />;
}

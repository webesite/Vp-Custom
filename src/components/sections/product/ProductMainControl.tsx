"use client";

import { useEffect, useRef } from "react";
import { useCart, type AddLine } from "@/components/cart/CartContext";

/** `{% javascript %}` of juul1-product-main.liquid: qty, add-ons, cart, gallery, lightbox, sticky bar. */
export function ProductMainControl({ merchandiseId, priceCents }: { merchandiseId: string; priceCents: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { add } = useCart();
  const addRef = useRef(add);
  addRef.current = add;

  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-j1-product]");
    if (!root) return;
    const ac = new AbortController();
    const on = (el: Element | null | undefined, ev: string, fn: (e: Event) => void, opts: AddEventListenerOptions = {}) =>
      el?.addEventListener(ev, fn, { ...opts, signal: ac.signal });
    let qty = 1;
    const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel);
    const qtyEl = $("[data-j1-qty]");
    const totalEl = $("[data-j1-total]");
    const stickyTotal = $("[data-j1-sticky-total]");
    const stickyOriginal = $("[data-j1-sticky-original]");
    const sticky = $("[data-j1-sticky]");
    const addons = () => Array.from(root.querySelectorAll<HTMLInputElement>("[data-j1-addon]"));
    const fmt = (cents: number) => (cents / 100).toFixed(2);
    const refresh = () => {
      const sum = addons().filter((c) => c.checked).reduce((a, c) => a + (parseInt(c.dataset.addonPrice || "0", 10) || 0), 0);
      const total = (priceCents + sum) * qty;
      if (qtyEl) qtyEl.textContent = String(qty);
      if (totalEl) totalEl.textContent = fmt(total);
      if (stickyTotal) stickyTotal.textContent = fmt(total);
      if (stickyOriginal) stickyOriginal.textContent = fmt(Math.round(total * 1.25));
    };
    on($("[data-j1-qty-minus]"), "click", () => { qty = Math.max(1, qty - 1); refresh(); });
    on($("[data-j1-qty-plus]"), "click", () => { qty += 1; refresh(); });
    addons().forEach((cb) =>
      on(cb, "change", () => {
        cb.closest(".j1-addon")?.classList.toggle("is-checked", cb.checked);
        refresh();
      }),
    );

    const buildLines = (): AddLine[] => [
      { merchandiseId, quantity: qty },
      ...addons().filter((c) => c.checked && c.dataset.addonVariant).map((c) => ({ merchandiseId: c.dataset.addonVariant!, quantity: qty })),
    ];
    const addToCart = async (redirect: string | null) => {
      if (!merchandiseId) return;
      try {
        await addRef.current(buildLines(), !redirect);
        if (redirect) window.location.href = redirect;
      } catch {
        window.location.href = "/cart";
      }
    };
    root.querySelectorAll("[data-j1-add]").forEach((b) => on(b, "click", () => addToCart(null)));
    root.querySelectorAll("[data-j1-buy]").forEach((b) => on(b, "click", () => addToCart("/checkout")));

    // Gallery thumbnails
    const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-slide]"));
    const thumbs = Array.from(root.querySelectorAll<HTMLElement>("[data-j1-thumb]"));
    let active = 0;
    const setSlide = (idx: number) => {
      active = idx;
      slides.forEach((s) => (s.hidden = s.getAttribute("data-j1-slide") !== String(idx)));
      thumbs.forEach((t) => t.classList.toggle("is-active", t.getAttribute("data-j1-thumb") === String(idx)));
    };
    thumbs.forEach((t) => on(t, "click", () => setSlide(parseInt(t.getAttribute("data-j1-thumb") || "0", 10))));

    // Lightbox
    const lightbox = $("[data-j1-lightbox]");
    const lightboxImg = $<HTMLImageElement>("[data-j1-lightbox-img]");
    const zoom = $("[data-j1-zoom]");
    if (zoom && lightbox && lightboxImg) {
      on(zoom, "click", () => {
        const cur = $<HTMLImageElement>(`[data-j1-slide="${active}"] img`) || $<HTMLImageElement>("[data-j1-slide] img");
        if (cur) lightboxImg.src = cur.currentSrc || cur.src;
        lightbox.classList.remove("hidden");
        lightbox.classList.add("flex");
      });
      on($("[data-j1-lightbox-close]"), "click", () => {
        lightbox.classList.add("hidden");
        lightbox.classList.remove("flex");
      });
    }

    // Mobile sticky bar
    if (sticky) on(window as unknown as Element, "scroll", () => sticky.classList.toggle("is-visible", window.scrollY > 680), { passive: true });

    refresh();
    return () => ac.abort();
  }, [merchandiseId, priceCents]);

  return <span ref={ref} hidden />;
}

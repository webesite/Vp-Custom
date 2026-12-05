"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartContext";

/**
 * `{% javascript %}` of sections/cart.liquid: line changes, qty input, order note.
 * The theme re-fetches the section HTML after each change; here the server
 * component is re-rendered with router.refresh(), and the drawer is resynced.
 */
export function CartPageControl() {
  const ref = useRef<HTMLSpanElement>(null);
  const router = useRouter();
  const { changeLine, setNote } = useCart();
  const api = useRef({ changeLine, setNote, router });
  api.current = { changeLine, setNote, router };

  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-cart-page-root]");
    if (!root) return;
    const ac = new AbortController();
    let noteTimer: ReturnType<typeof setTimeout> | null = null;

    const change = async (lineId: string, quantity: number) => {
      root.classList.add("is-updating");
      try {
        await api.current.changeLine(lineId, quantity);
        api.current.router.refresh();
      } finally {
        // router.refresh() swaps the content asynchronously; keep the dimmed state briefly like the section fetch.
        setTimeout(() => root.classList.remove("is-updating"), 150);
      }
    };

    root.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement;
        const line = target.closest<HTMLElement>("[data-cart-line]");
        const id = line?.getAttribute("data-cart-line");
        const input = line?.querySelector<HTMLInputElement>("[data-cart-qty-input]");
        if (target.closest("[data-cart-remove]") && id) return void change(id, 0);
        if (target.closest("[data-cart-decrease]") && id && input) return void change(id, Math.max(0, parseInt(input.value, 10) - 1));
        if (target.closest("[data-cart-increase]") && id && input) return void change(id, parseInt(input.value, 10) + 1);
        if (target.closest("[data-cart-save-note]")) {
          const textarea = root.querySelector<HTMLTextAreaElement>("[data-cart-note]");
          const status = root.querySelector<HTMLElement>("[data-cart-note-status]");
          api.current.setNote(textarea?.value ?? "").then(() => {
            if (!status) return;
            status.classList.remove("opacity-0");
            if (noteTimer) clearTimeout(noteTimer);
            noteTimer = setTimeout(() => status.classList.add("opacity-0"), 2000);
          });
        }
      },
      { signal: ac.signal },
    );
    root.addEventListener(
      "change",
      (e) => {
        const input = (e.target as HTMLElement).closest<HTMLInputElement>("[data-cart-qty-input]");
        const id = input?.closest("[data-cart-line]")?.getAttribute("data-cart-line");
        if (!input || !id) return;
        change(id, Math.max(0, parseInt(input.value, 10) || 0));
      },
      { signal: ac.signal },
    );
    return () => {
      ac.abort();
      if (noteTimer) clearTimeout(noteTimer);
    };
  }, []);

  return <span ref={ref} hidden />;
}

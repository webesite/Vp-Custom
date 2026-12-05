"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "j1_wishlist";

type Ctx = { handles: string[]; count: number; has: (h: string) => boolean; toggle: (h: string) => boolean; remove: (h: string) => void };
const WishCtx = createContext<Ctx | null>(null);

function read(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

/** snippets/wishlist.liquid (window.J1Wishlist + toast), same localStorage key. */
export function WishlistProvider({ children, labels }: { children: React.ReactNode; labels: { added: string; removed: string; view: string } }) {
  const [handles, setHandles] = useState<string[]>([]);
  const [toast, setToast] = useState<{ active: boolean; visible: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setHandles(read());
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setHandles(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((next: string[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setHandles(next);
    window.dispatchEvent(new CustomEvent("wishlist:change", { detail: { handles: next, count: next.length } }));
  }, []);

  const toggle = useCallback(
    (h: string) => {
      const cur = read();
      const i = cur.indexOf(h);
      const active = i === -1;
      if (active) cur.push(h);
      else cur.splice(i, 1);
      save(cur);
      setToast({ active, visible: true });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setToast((t) => (t ? { ...t, visible: false } : t)), 2200);
      return active;
    },
    [save],
  );

  const value = useMemo<Ctx>(
    () => ({
      handles,
      count: handles.length,
      has: (h) => handles.includes(h),
      toggle,
      remove: (h) => save(read().filter((x) => x !== h)),
    }),
    [handles, toggle, save],
  );

  return (
    <WishCtx.Provider value={value}>
      {children}
      <div className={`j1-wishlist-toast${toast ? (toast.active ? " is-added" : " is-removed") : ""}${toast?.visible ? " is-visible" : ""}`} role="status" aria-live="polite">
        <span className="j1-wishlist-toast__icon">
          {toast?.active ? (
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-10-9.1C.6 8.7 2 5 5.6 4.2c2-.5 4 .3 5.4 2 1.4-1.7 3.4-2.5 5.4-2C19.9 5 21.4 8.7 20 11.9 17.5 16.4 12 21 12 21z" /></svg>
          ) : toast ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          ) : null}
        </span>
        <div className="j1-wishlist-toast__body">
          <span className="j1-wishlist-toast__title">{toast ? (toast.active ? labels.added : labels.removed) : ""}</span>
          <Link href="/pages/wishlist" className="j1-wishlist-toast__link">{labels.view}</Link>
        </div>
      </div>
    </WishCtx.Provider>
  );
}

export function useWishlist(): Ctx {
  const c = useContext(WishCtx);
  if (!c) throw new Error("useWishlist outside WishlistProvider");
  return c;
}

/** `[data-wishlist-toggle]` heart button. */
export function WishlistButton({ handle, className, children }: { handle: string; className: string; children: React.ReactNode }) {
  const { has, toggle } = useWishlist();
  const active = has(handle);
  return (
    <button
      type="button"
      data-wishlist-toggle
      data-product-handle={handle}
      className={`${className}${active ? " is-active" : ""}`}
      aria-pressed={active}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(handle);
      }}
    >
      {children}
    </button>
  );
}

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

export type ClientCartLine = import("@/lib/data/cart").CartLine;
export type ClientCart = {
  id: string; checkoutUrl: string; totalQuantity: number; subtotal: number; total: number; currency: string; note: string; lines: ClientCartLine[];
};
export type AddLine = { merchandiseId: string; quantity: number; attributes?: { key: string; value: string }[] };

type Ctx = {
  cart: ClientCart | null;
  count: number;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  add: (lines: AddLine[], openAfter?: boolean) => Promise<ClientCart | null>;
  changeLine: (lineId: string, quantity: number) => Promise<void>;
  setNote: (note: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const CartCtx = createContext<Ctx | null>(null);

async function call(body?: unknown): Promise<ClientCart | null> {
  const res = await fetch("/api/cart", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
  const json = (await res.json()) as { cart?: ClientCart | null; error?: string };
  if (!res.ok) throw new Error(json.error || "Cart request failed");
  return json.cart ?? null;
}

/** Replaces window.J1Cart from snippets/cart-drawer.liquid. */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<ClientCart | null>(null);
  const [isOpen, setOpen] = useState(false);
  const pathname = usePathname();
  // the checkout and cart pages already show the cart, so the drawer never opens there
  const onCartPage = /^\/(checkout|cart)(\/|$)/.test(pathname ?? "");

  // close the drawer whenever the page changes (e.g. after "Proceed to checkout")
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const refresh = useCallback(async () => {
    try {
      setCart(await call());
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const add = useCallback(async (lines: AddLine[], openAfter = true) => {
    const c = await call({ action: "add", lines });
    setCart(c);
    if (openAfter && !onCartPage) setOpen(true);
    return c;
  }, [onCartPage]);

  const changeLine = useCallback(async (lineId: string, quantity: number) => {
    try {
      setCart(await call({ action: "update", lineId, quantity }));
    } catch {
      await refresh();
    }
  }, [refresh]);

  const setNote = useCallback(async (note: string) => {
    setCart(await call({ action: "note", note }));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      cart,
      count: cart?.totalQuantity ?? 0,
      isOpen,
      // on checkout the header cart icon goes to the full cart page instead
      openDrawer: () => {
        if (!onCartPage) setOpen(true);
        else if (pathname?.startsWith("/checkout")) window.location.assign("/cart");
      },
      closeDrawer: () => setOpen(false),
      add,
      changeLine,
      setNote,
      refresh,
    }),
    [cart, isOpen, add, changeLine, setNote, refresh, onCartPage, pathname],
  );
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart(): Ctx {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}

export const fmtMoney = (n: number) => n.toFixed(2);

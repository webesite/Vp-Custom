"use client";
import { useEffect } from "react";
import { useCart } from "./CartContext";

/** Re-reads the cart once on mount (e.g. after checkout emptied it on the server). */
export function CartRefresh() {
  const { refresh } = useCart();
  useEffect(() => {
    refresh();
  }, [refresh]);
  return null;
}

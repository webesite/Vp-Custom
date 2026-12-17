"use client";

import { useState } from "react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

/** Quantity stepper + Add to cart for a Best Sellers card. */
export function BestSellerBuy({ variantId, title, label, max }: { variantId: string; title: string; label: string; max?: number | null }) {
  const [qty, setQty] = useState(1);
  const cap = max && max > 0 ? Math.min(max, 99) : 99;
  return (
    <div className="vp-bsx__buy">
      <div className="vp-bsx__qty" role="group" aria-label={`Quantity for ${title}`}>
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <span aria-live="polite">{qty}</span>
        <button type="button" onClick={() => setQty((q) => Math.min(cap, q + 1))} disabled={qty >= cap} aria-label="Increase quantity">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
        </button>
      </div>
      <AddToCartButton lines={[{ merchandiseId: variantId, quantity: qty }]} ariaLabel={`Add ${qty} ${title} to cart`} className="vp-bsx__add">
        {label}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg>
      </AddToCartButton>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useCart, type AddLine } from "./CartContext";

/**
 * Equivalent of the theme's `<form action="/cart/add">` + the global submit
 * interceptor in cart-drawer.liquid (spinner → "Added" → original label).
 */
export function AddToCartButton({
  lines,
  className,
  children,
  disabled,
  ariaLabel,
  openDrawer = true,
  quiet = false,
  type = "button",
  title,
}: {
  lines: AddLine[];
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  openDrawer?: boolean;
  /** Keep the label unchanged (theme's external `form=` submit buttons get no spinner). */
  quiet?: boolean;
  type?: "button" | "submit";
  title?: string;
}) {
  const { add } = useCart();
  const [state, setState] = useState<"idle" | "loading" | "added">("idle");
  return (
    <button
      type={type}
      name={quiet ? undefined : "add"}
      title={title}
      className={className}
      disabled={disabled || state === "loading"}
      aria-busy={state === "loading" || undefined}
      aria-label={ariaLabel}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!lines.length) return;
        if (quiet) {
          await add(lines, openDrawer).catch(() => undefined);
          return;
        }
        setState("loading");
        try {
          await add(lines, openDrawer);
          setState("added");
          setTimeout(() => setState("idle"), 1400);
        } catch {
          setState("idle");
        }
      }}
    >
      {state === "loading" ? (
        <>
          <svg className="j1-add-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
          <span>Adding…</span>
        </>
      ) : state === "added" ? (
        <>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
          <span>Added</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/components/cart/CartContext";
import { ShopImage } from "@/components/ui/ShopImage";
import { Dropdown, swatchOf } from "./ProductBuyBox";

export type QuickViewProduct = {
  handle: string;
  url: string;
  title: string;
  vendor: string;
  intro: string;
  images: string[];
  /** e.g. "Colour" — label above the dropdown */
  optionName: string;
  variants: { id: string; title: string; price: number; compareAtPrice: number; available: boolean }[];
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Small product popup: photos, price, variant choice, quantity and add to cart, without leaving the page. */
export function QuickView({ product, money, onClose }: { product: QuickViewProduct; money: (n: number) => string; onClose: () => void }) {
  const { add } = useCart();
  // nothing pre-selected when there is a choice to make; a single variant is picked for you
  const [vi, setVi] = useState(product.variants.length === 1 ? 0 : -1);
  const [needPick, setNeedPick] = useState(false);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const v = vi >= 0 ? product.variants[vi] : undefined;
  const shown = v ?? product.variants.find((x) => x.available) ?? product.variants[0];
  const anyInStock = product.variants.some((x) => x.available);
  const showVariants = product.variants.length > 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const addToCart = async () => {
    if (!v) {
      setNeedPick(true);
      // open the option list so the customer can choose right away
      const el = document.getElementById("qv-opt");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => {
        if (el && el.getAttribute("aria-expanded") !== "true") el.click();
        el?.focus({ preventScroll: true });
      }, 300);
      return;
    }
    if (!v.available || state === "busy") return;
    setState("busy");
    try {
      await add([{ merchandiseId: v.id, quantity: qty }], true);
      setState("done");
      setTimeout(onClose, 700);
    } catch {
      setState("idle");
    }
  };

  return createPortal(
    <div className="vp-qv" role="dialog" aria-modal="true" aria-label={product.title} onClick={onClose}>
      <div className="vp-qv__box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="vp-qv__close" aria-label="Close" onClick={onClose}>
          <Icon d="M18 6 6 18M6 6l12 12" />
        </button>
        <div className="vp-qv__media">
          <div className="vp-qv__stage">{product.images[img] && <ShopImage key={product.images[img]} src={product.images[img]} width={800} alt={product.title} />}</div>
          {product.images.length > 1 && (
            <div className="vp-qv__thumbs">
              {product.images.map((u, i) => (
                <button key={u} type="button" className={i === img ? "is-on" : ""} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}>
                  <ShopImage src={u} width={140} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="vp-qv__info">
          {product.vendor && <p className="vp-qv__vendor">{product.vendor}</p>}
          <h2 className="vp-qv__title">{product.title}</h2>
          <p className={`vp-qv__stock${(v ? v.available : anyInStock) ? "" : " is-out"}`}>
            <i aria-hidden="true" />
            {v ? (v.available ? "In stock" : "Sold out") : anyInStock ? "In stock" : "Sold out"}
          </p>
          <p className="vp-qv__price">
            {shown && money(shown.price)}
            {shown && shown.compareAtPrice > shown.price && <s>{money(shown.compareAtPrice)}</s>}
          </p>
          {product.intro && <p className="vp-qv__intro">{product.intro}</p>}
          {showVariants && (
            <div className={`vp-qv__opt${needPick && !v ? " is-missing" : ""}`}>
              <label className="vp-qv__opt-label" htmlFor="qv-opt">
                {product.optionName}: <b>{v ? v.title : "Choose one"}</b>
              </label>
              <Dropdown
                id="qv-opt"
                value={v?.title ?? ""}
                onChange={(t) => {
                  setVi(product.variants.findIndex((x) => x.title === t));
                  setNeedPick(false);
                }}
                placeholder={`Choose ${product.optionName.toLowerCase()}`}
                invalid={needPick && !v}
                items={product.variants.map((x) => ({ value: x.title, label: x.title, dot: swatchOf(x.title), disabled: !x.available, note: x.available ? undefined : "Sold out" }))}
              />
            </div>
          )}
          <div className="vp-qv__buy">
            <div className="vp-qv__qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button type="button" className={`vp-qv__add${!v && showVariants ? " is-locked" : ""}`} aria-disabled={!v && showVariants} onClick={addToCart} disabled={(v ? !v.available : !anyInStock) || state === "busy"}>
              {(v ? !v.available : !anyInStock) ? "Sold out" : state === "busy" ? "Adding…" : state === "done" ? "Added ✓" : v ? "Add to cart" : `Select ${product.optionName.toLowerCase()} first`}
            </button>
          </div>
          <a href={product.url} className="vp-qv__more">
            View full details <Icon d="M5 12h14M13 6l6 6-6 6" />
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}

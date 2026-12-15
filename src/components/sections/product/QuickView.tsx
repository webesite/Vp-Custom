"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/components/cart/CartContext";
import { ShopImage } from "@/components/ui/ShopImage";

export type QuickViewProduct = {
  handle: string;
  url: string;
  title: string;
  vendor: string;
  intro: string;
  images: string[];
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
  const firstOk = product.variants.findIndex((v) => v.available);
  const [vi, setVi] = useState(firstOk < 0 ? 0 : firstOk);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const v = product.variants[vi];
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
    if (!v?.available || state === "busy") return;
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
          <p className={`vp-qv__stock${v?.available ? "" : " is-out"}`}>
            <i aria-hidden="true" />
            {v?.available ? "In stock" : "Sold out"}
          </p>
          <p className="vp-qv__price">
            {v && money(v.price)}
            {v && v.compareAtPrice > v.price && <s>{money(v.compareAtPrice)}</s>}
          </p>
          {product.intro && <p className="vp-qv__intro">{product.intro}</p>}
          {showVariants && (
            <div className="vp-qv__opts" role="radiogroup" aria-label="Options">
              {product.variants.map((x, i) => (
                <button key={x.id} type="button" role="radio" aria-checked={i === vi} className={`${i === vi ? "is-on" : ""}${x.available ? "" : " is-out"}`} onClick={() => setVi(i)}>
                  {x.title}
                </button>
              ))}
            </div>
          )}
          <div className="vp-qv__buy">
            <div className="vp-qv__qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button type="button" className="vp-qv__add" onClick={addToCart} disabled={!v?.available || state === "busy"}>
              {!v?.available ? "Sold out" : state === "busy" ? "Adding…" : state === "done" ? "Added ✓" : `Add to cart · ${money((v?.price ?? 0) * qty)}`}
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

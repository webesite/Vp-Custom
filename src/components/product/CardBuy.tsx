"use client";

import { useRef, useState } from "react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CardSelect } from "./CardSelect";
import { useStoreUi } from "@/components/ui/StoreUi";

/** Quantity stepper + Add to cart on a product card. */
export function CardBuy({ variantId, title, label: sectionLabel, max }: { variantId: string; title: string; label: string; max?: number | null }) {
  const label = useStoreUi().cardSet.addLabel || sectionLabel;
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

export type CardChoiceVariant = { id: string; opts: string[]; available: boolean; quantity: number | null; now: string; was: string; save: string };

/**
 * Card buy box for products with options: one dropdown per option (Colour, Flavour, Box size…),
 * optional nicotine strength, the price of the picked variant, quantity and Add to cart.
 */
export function CardChoiceBuy({
  title,
  label: sectionLabel,
  soldOutLabel: sectionSoldOut,
  options,
  variants,
  strengths = [],
  base,
}: {
  title: string;
  label: string;
  soldOutLabel: string;
  options: { name: string; values: string[] }[];
  variants: CardChoiceVariant[];
  strengths?: string[];
  /** Price shown until a variant is picked (the product's lowest price). */
  base: { now: string; was: string; save: string };
}) {
  const { cardSet } = useStoreUi();
  const label = cardSet.addLabel || sectionLabel;
  const soldOutLabel = cardSet.soldOutLabel || sectionSoldOut;
  // nothing is pre-selected: the customer picks every option on purpose
  const [picked, setPicked] = useState<string[]>(() => options.map(() => ""));
  const [strength, setStrength] = useState(strengths.length === 1 ? strengths[0] : "");
  const [qty, setQty] = useState(1);
  const [tried, setTried] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const done = picked.every(Boolean);
  const v = done ? variants.find((x) => x.opts.every((o, i) => o === picked[i])) : undefined;
  const cap = v?.quantity && v.quantity > 0 ? Math.min(v.quantity, 99) : 99;
  // a value is sold out when no in-stock variant has it together with the other picks (empty picks match anything)
  const inStock = (oi: number, val: string) =>
    variants.some((x) => x.available && x.opts[oi] === val && x.opts.every((o, i) => i === oi || !picked[i] || o === picked[i]));
  const pick = (oi: number, val: string) => {
    const next = picked.map((o, i) => (i === oi ? val : o));
    // if that full combination doesn't exist, clear the other choices so they can be picked again
    if (val && next.every(Boolean) && !variants.some((x) => x.opts.every((o, i) => o === next[i]))) {
      setPicked(next.map((o, i) => (i === oi ? o : "")));
    } else setPicked(next);
    setQty(1);
  };
  const missingStrength = strengths.length > 0 && !strength;
  const complete = done && !missingStrength;
  const show = v ?? null;
  const onIncomplete = () => {
    setTried(true);
    boxRef.current?.querySelector<HTMLButtonElement>(".vp-cs.is-empty")?.focus();
  };
  return (
    <div className="vp-bsx__buybox" ref={boxRef}>
      <div className="vp-bsx__opts">
        {options.map((o, oi) => (
          <CardSelect
            key={o.name}
            name={o.name}
            value={picked[oi]}
            placeholder={`Choose ${o.name.toLowerCase()}`}
            items={o.values.map((val) => ({ value: val, soldOut: !inStock(oi, val) }))}
            onChange={(val) => pick(oi, val)}
            missing={tried && !picked[oi]}
            colour={/^colou?rs?$/i.test(o.name.trim())}
            ariaLabel={`${o.name} for ${title}`}
          />
        ))}
        {strengths.length > 0 && (
          <CardSelect
            name="Nicotine"
            value={strength}
            placeholder="Choose strength"
            items={strengths.map((n) => ({ value: n }))}
            onChange={setStrength}
            missing={tried && missingStrength}
            ariaLabel={`Nicotine strength for ${title}`}
          />
        )}
        {tried && !complete && <p className="vp-bsx__hint">Please choose {options.filter((_, i) => !picked[i]).map((o) => o.name.toLowerCase()).concat(missingStrength ? ["strength"] : []).join(" & ")}</p>}
      </div>
      <div className="vp-bsx-card__price">
        <span className="vp-bsx-card__now">{show ? show.now : base.now}</span>
        {(show ? show.was : base.was) && <span className="vp-bsx-card__was">{show ? show.was : base.was}</span>}
        {(show ? show.save : base.save) && <span className="vp-bsx-card__save">Save {show ? show.save : base.save}</span>}
      </div>
      {done && v && !v.available ? (
        <div className="vp-bsx__buy">
          <span className="vp-bsx__add is-disabled">{soldOutLabel}</span>
        </div>
      ) : (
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
          {complete && v ? (
            <AddToCartButton
              lines={[{ merchandiseId: v.id, quantity: qty, ...(strength ? { attributes: [{ key: "Nicotine", value: strength }] } : {}) }]}
              ariaLabel={`Add ${qty} ${title} (${v.opts.join(" / ")}) to cart`}
              className="vp-bsx__add"
            >
              {label}
              {CART_ICON}
            </AddToCartButton>
          ) : (
            <button type="button" className="vp-bsx__add" onClick={onIncomplete} aria-label={`Choose options for ${title}`}>
              {label}
              {CART_ICON}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const CART_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg>
);

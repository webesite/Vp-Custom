"use client";

import { lineChoices } from "@/lib/cart-display";
import Link from "next/link";
import { useCart } from "./CartContext";
import { formatMoney } from "@/lib/money-format";
import { useStoreUi } from "@/components/ui/StoreUi";

const Svg = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.split("|").map((p) => <path key={p} d={p} />)}
  </svg>
);
const BAG = "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z|M3 6h18|M16 10a4 4 0 0 1-8 0";
const TRUCK = "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2|M15 18H9|M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14|M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z|M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z";
const TRASH = "M3 6h18|M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6|M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2|M10 11v6|M14 11v6";
const CASH = "M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z|M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z|M6 12h.01M18 12h.01";

/** "Add {amount} more…": puts the amount where {amount} is (or at the end). */
function withAmount(text: string, amount: React.ReactNode) {
  const [a, b] = text.includes("{amount}") ? text.split("{amount}", 2) : [text + " ", ""];
  return <>{a}{amount}{b}</>;
}

/** snippets/cart-drawer.liquid — delivery follows Admin → Settings → Checkout, same as the checkout page. */
export function CartDrawer({ showColour = false, shippingFee = 0, freeShippingOver = 0, moneyFormat = "" }: { showColour?: boolean; shippingFee?: number; freeShippingOver?: number; moneyFormat?: string }) {
  const { cart, count, isOpen, closeDrawer, changeLine } = useCart();
  const t = useStoreUi().cart;
  const fmtMoney = (n: number) => (moneyFormat ? formatMoney(n, moneyFormat) : `${cart?.currency || "AED"} ${n.toFixed(2)}`);
  const lines = cart?.lines ?? [];
  const subtotal = cart?.total ?? 0;
  const free = shippingFee <= 0 || (freeShippingOver > 0 && subtotal >= freeShippingOver);
  const shipping = free ? 0 : shippingFee;
  const toFree = !free && freeShippingOver > 0 ? freeShippingOver - subtotal : 0;
  const pct = freeShippingOver > 0 ? Math.min(100, Math.round((subtotal / freeShippingOver) * 100)) : 100;
  return (
    <div data-j1-cart-drawer>
      <div data-j1-cart-overlay onClick={closeDrawer} className={`vp-cd__overlay${isOpen ? " is-open" : ""}`} aria-hidden="true"></div>
      <aside data-j1-cart-panel className={`vp-cd${isOpen ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Shopping cart">
        <header className="vp-cd__head">
          <span className="vp-cd__badge"><Svg d={BAG} /></span>
          <div className="vp-cd__title">
            <h2>{t.title}</h2>
            <p><span data-j1-cart-drawer-count>{count}</span> {count === 1 ? "item" : "items"} {t.countText}</p>
          </div>
          <button type="button" onClick={closeDrawer} aria-label="Close cart" className="vp-cd__close"><Svg d="M18 6 6 18|m6 6 12 12" /></button>
        </header>

        {count > 0 && (
          <div className={`vp-cd__ship${toFree > 0 ? "" : " is-done"}`}>
            <p>
              <Svg d={TRUCK} />
              {toFree > 0 ? (
                <span>{withAmount(t.progressText, <b key="a">{fmtMoney(toFree)}</b>)}</span>
              ) : (
                <span>{t.freeText}</span>
              )}
              {freeShippingOver > 0 && <em>{pct}%</em>}
            </p>
            {freeShippingOver > 0 && <span className="vp-cd__bar"><i style={{ width: `${pct}%` }} /></span>}
          </div>
        )}

        <div className="vp-cd__items" data-j1-cart-items>
          {count === 0 ? (
            <div className="vp-cd__empty">
              <span className="vp-cd__emptyicon"><Svg d={BAG} /></span>
              <h3>{t.emptyTitle}</h3>
              <p>{t.emptyText}</p>
              <Link href={t.emptyLink} onClick={closeDrawer} className="vp-cd__shop">{t.emptyButton} <Svg d="M5 12h14|m12 5 7 7-7 7" /></Link>
            </div>
          ) : (
            lines.map((item) => {
              const choice = lineChoices(item, showColour);
              return (
                <div key={item.id} className="vp-cd__item">
                  <Link href={item.url} onClick={closeDrawer} className="vp-cd__img" tabIndex={-1} aria-hidden="true">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`${item.image}${item.image.includes("?") ? "&" : "?"}width=160`} alt="" loading="lazy" />
                    ) : (
                      <Svg d={BAG} />
                    )}
                  </Link>
                  <div className="vp-cd__info">
                    <Link href={item.url} onClick={closeDrawer} className="vp-cd__name">{item.productTitle}</Link>
                    {choice && <p className="vp-cd__choice">{choice}</p>}
                    <div className="vp-cd__row">
                      <span className="vp-cd__price">
                        {fmtMoney(item.lineTotal)}
                        {item.originalLineTotal > item.lineTotal && <s>{fmtMoney(item.originalLineTotal)}</s>}
                      </span>
                      <div className="vp-cd__qty">
                        <button type="button" onClick={() => changeLine(item.id, Math.max(0, item.quantity - 1))} aria-label="Decrease quantity"><Svg d="M5 12h14" /></button>
                        <span data-j1-cart-qty>{item.quantity}</span>
                        <button type="button" onClick={() => changeLine(item.id, item.quantity + 1)} aria-label="Increase quantity"><Svg d="M12 5v14|M5 12h14" /></button>
                      </div>
                    </div>
                  </div>
                  <button type="button" onClick={() => changeLine(item.id, 0)} aria-label="Remove item" className="vp-cd__remove"><Svg d={TRASH} /></button>
                </div>
              );
            })
          )}
        </div>

        <footer className={`vp-cd__foot${count === 0 ? " hidden" : ""}`} data-j1-cart-footer>
          <dl>
            <div><dt>Subtotal</dt><dd>{fmtMoney(subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd className={shipping ? "" : "is-free"}>{shipping ? fmtMoney(shipping) : "FREE"}</dd></div>
            <div className="is-total"><dt>Total</dt><dd>{fmtMoney(subtotal + shipping)}</dd></div>
          </dl>
          <Link href="/cart/checkout" prefetch={false} onClick={closeDrawer} className="vp-cd__checkout">
            {t.checkoutLabel}
            <Svg d="M5 12h14|m12 5 7 7-7 7" />
          </Link>
          {t.showTrust && t.trustText && <p className="vp-cd__trust"><Svg d={CASH} /> {t.trustText}</p>}
        </footer>
      </aside>
    </div>
  );
}

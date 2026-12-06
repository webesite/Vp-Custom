"use client";

import { lineChoices } from "@/lib/cart-display";
import Link from "next/link";
import { fmtMoney, useCart } from "./CartContext";

const BagIcon = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
);

/** snippets/cart-drawer.liquid */
export function CartDrawer({ showColour = false }: { showColour?: boolean }) {
  const { cart, count, isOpen, closeDrawer, changeLine } = useCart();
  const lines = cart?.lines ?? [];
  return (
    <div data-j1-cart-drawer>
      <div
        data-j1-cart-overlay
        onClick={closeDrawer}
        className={`fixed inset-0 bg-black/60 z-[80] cursor-pointer transition-opacity duration-300${isOpen ? "" : " opacity-0 pointer-events-none"}`}
        aria-hidden="true"
      ></div>
      <aside
        data-j1-cart-panel
        className={`fixed right-0 top-0 h-dvh w-full sm:max-w-[400px] border-l z-[80] shadow-2xl flex flex-col overflow-hidden bg-white border-zinc-200 transition-transform duration-300 ease-out${isOpen ? "" : " translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div className="px-5 py-4 border-b flex items-center justify-between gap-2 flex-shrink-0 border-zinc-100">
          <div className="flex items-center gap-2 min-w-0 overflow-hidden text-zinc-900">
            <BagIcon className="w-4 h-4 flex-shrink-0 text-brand" />
            <span className="font-bold uppercase tracking-wider text-xs truncate">
              Shopping Cart (<span data-j1-cart-drawer-count>{count}</span>)
            </span>
          </div>
          <button type="button" onClick={closeDrawer} aria-label="Close cart" className="p-1.5 rounded-full transition-colors cursor-pointer flex-shrink-0 hover:bg-zinc-100 text-zinc-400 hover:text-zinc-900">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4" data-j1-cart-items>
          {count === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
              <BagIcon className="w-12 h-12 text-zinc-300" />
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Your cart is empty</p>
            </div>
          ) : (
            lines.map((item) => (
              <div key={item.id} className="relative flex gap-3 p-4 pr-10 border rounded-2xl bg-zinc-50 border-zinc-200/80">
                <button
                  type="button"
                  onClick={() => changeLine(item.id, 0)}
                  aria-label="Remove item"
                  className="absolute top-3 right-3 p-1.5 rounded-full transition-colors cursor-pointer hover:bg-brand/10 text-zinc-400 hover:text-brand"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                </button>
                <div className="w-14 h-14 rounded-xl flex-shrink-0 overflow-hidden bg-white border border-zinc-200 flex items-center justify-center">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${item.image}${item.image.includes("?") ? "&" : "?"}width=120`} alt="" loading="lazy" className="w-full h-full object-contain p-1" />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-zinc-300/40 block"></span>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="w-full text-xs font-bold text-zinc-800 line-clamp-2">{item.productTitle}</p>
                  {lineChoices(item, showColour) && <p className="w-full text-[11px] font-semibold text-zinc-500">{lineChoices(item, showColour)}</p>}
                  <p className="text-[11px] font-black mt-1 text-zinc-900">{fmtMoney(item.lineTotal)}</p>
                  <div className="mt-2 inline-flex items-center rounded-full border border-zinc-200 bg-white">
                    <button type="button" onClick={() => changeLine(item.id, Math.max(0, item.quantity - 1))} aria-label="Decrease quantity" className="w-7 h-7 flex items-center justify-center rounded-full transition-colors cursor-pointer text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12" /></svg>
                    </button>
                    <span data-j1-cart-qty className="w-7 text-center text-xs font-black tabular-nums text-zinc-900">{item.quantity}</span>
                    <button type="button" onClick={() => changeLine(item.id, item.quantity + 1)} aria-label="Increase quantity" className="w-7 h-7 flex items-center justify-center rounded-full transition-colors cursor-pointer text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className={`p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t backdrop-blur-md space-y-4 flex-shrink-0 border-zinc-100 bg-zinc-50/80${count === 0 ? " hidden" : ""}`} data-j1-cart-footer>
          <div className="flex justify-between items-end text-left">
            <div>
              <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Subtotal</p>
              <p className="text-xs text-zinc-400 font-light mt-0.5">Taxes &amp; shipping added at checkout</p>
            </div>
            <span className="text-2xl font-black text-zinc-950">{fmtMoney(cart?.total ?? 0)}</span>
          </div>
          <Link
            href="/cart/checkout"
            prefetch={false}
            className="w-full font-black uppercase tracking-widest text-xs py-4 rounded-full flex items-center justify-center gap-2 transition-all transform hover:scale-[1.01] cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-lg shadow-zinc-950/15"
          >
            Proceed to Checkout
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
          </Link>
        </div>
      </aside>
    </div>
  );
}

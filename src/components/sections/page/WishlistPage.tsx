"use client";

import { useEffect, useState } from "react";
import { useWishlist, WishlistButton } from "@/components/wishlist/WishlistContext";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

type Item = { handle: string; title: string; url: string; image: string | null; price: number; compareAtPrice: number; available: boolean; variantId: string | null };
type Labels = { eyebrow: string; heading: string; loading: string; emptyHeading: string; emptyMessage: string; continueShopping: string; addToCart: string };

/** sections/wishlist.liquid: saved handles come from localStorage, so the grid is built on the client. */
export function WishlistPage({ labels }: { labels: Labels }) {
  const { has, remove } = useWishlist();
  const [items, setItems] = useState<Item[] | null>(null);
  const [currency, setCurrency] = useState("");

  // Load once the provider has read localStorage; later removals just filter the loaded list.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useEffect(() => {
    if (loadedFor !== null) return;
    let stored: string[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem("j1_wishlist") || "[]");
      stored = Array.isArray(raw) ? raw.map(String) : [];
    } catch {}
    const key = stored.join(",");
    setLoadedFor(key);
    if (!stored.length) {
      setItems([]);
      return;
    }
    fetch(`/api/wishlist-products?handles=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { currency: string; missing: string[]; products: Item[] } | null) => {
        if (!j) return setItems([]);
        j.missing.forEach((h) => remove(h));
        setCurrency(j.currency);
        setItems(j.products);
      })
      .catch(() => setItems([]));
  }, [loadedFor, remove]);

  // A heart click removes the handle from the wishlist, which drops the card here.
  const shown = items === null ? null : items.filter((p) => has(p.handle));
  const fmt = (n: number) => (currency ? `${currency} ` : "") + n.toFixed(2);

  return (
    <>
      {/* Like the theme, all three states are in the markup and toggled with `hidden`. */}
      <div data-wishlist-loading className={`${shown === null ? "" : "hidden "}py-24 text-center text-xs font-bold uppercase tracking-widest text-zinc-400`}>{labels.loading}</div>
      <div data-wishlist-empty className={`${shown?.length === 0 ? "" : "hidden "}rounded-3xl border border-dashed border-zinc-300 bg-white/60 py-20 px-6 text-center`}>
          <svg className="w-12 h-12 mx-auto text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
          </svg>
          <h2 className="mt-4 text-lg font-bold text-zinc-800">{labels.emptyHeading}</h2>
          <p className="mt-2 text-sm text-zinc-500 max-w-sm mx-auto">{labels.emptyMessage}</p>
          <a href="/collections/all" className="inline-flex mt-6 items-center gap-1.5 font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-full transition-all bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10 cursor-pointer">
            {labels.continueShopping}
          </a>
        </div>
      {shown && shown.length > 0 && (
        <div data-wishlist-grid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shown.map((p) => {
            const hasCompare = p.compareAtPrice > p.price;
            return (
              <div key={p.handle} className="group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:border-zinc-300/80 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)]" data-wishlist-card data-product-handle={p.handle}>
                <div className="w-full h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                  {hasCompare && (
                    <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-md bg-success">
                      -{Math.round(((p.compareAtPrice - p.price) * 100) / p.compareAtPrice)}% OFF
                    </span>
                  )}
                  <WishlistButton handle={p.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-1.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
                    </svg>
                  </WishlistButton>
                  <a href={p.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image && <img src={`${p.image}${p.image.includes("?") ? "&" : "?"}width=600`} alt="" loading="lazy" className="object-contain w-full h-full drop-shadow-xl" />}
                  </a>
                </div>
                <div className="mt-5 space-y-2 text-left flex-1">
                  <h3 className="text-base font-bold transition-colors text-zinc-900">
                    <a href={p.url} className="hover:text-brand cursor-pointer">{p.title}</a>
                  </h3>
                </div>
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-zinc-100">
                  <div className="flex items-end flex-wrap gap-x-2 gap-y-1">
                    <span className="text-lg font-black text-zinc-950">{fmt(p.price)}</span>
                    {hasCompare && <span className="text-xs line-through text-zinc-400 ml-2">{fmt(p.compareAtPrice)}</span>}
                  </div>
                  {p.available && p.variantId ? (
                    <AddToCartButton quiet lines={[{ merchandiseId: p.variantId, quantity: 1 }]} className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                        <path d="M3 6h18" />
                        <path d="M16 10a4 4 0 0 1-8 0" />
                      </svg>
                      {labels.addToCart}
                    </AddToCartButton>
                  ) : (
                    <span className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full bg-zinc-100 text-zinc-400 cursor-not-allowed">Sold out</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

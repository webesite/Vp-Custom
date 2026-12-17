"use client";

import { useEffect, useState } from "react";
import { useWishlist } from "@/components/wishlist/WishlistContext";
import { ProductCard } from "@/components/product/ProductCard";

type Item = { handle: string; title: string; url: string; image: string | null; price: number; compareAtPrice: number; available: boolean; variantId: string | null; needsChoice?: boolean; choice?: import("@/lib/data/products").CardChoice | null; strengths?: string[] };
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
          {shown.map((p, i) => (
            <ProductCard
              key={p.handle}
              p={{ url: p.url, handle: p.handle, title: p.title, image: p.image ? { url: p.image } : null, price: p.price, compare: p.compareAtPrice, available: p.available, variantId: p.variantId, needsChoice: p.needsChoice, choice: p.choice, strengths: p.strengths }}
              money={fmt}
              index={i}
              addLabel={labels.addToCart}
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 25vw"
            />
          ))}
        </div>
      )}
    </>
  );
}

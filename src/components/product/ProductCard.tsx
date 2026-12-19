import Link from "next/link";
import type { ReactNode } from "react";
import { ShopImage } from "@/components/ui/ShopImage";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { CardText } from "@/components/ui/StoreUi";
import { CardBuy, CardChoiceBuy } from "./CardBuy";
import { CardPerks } from "./CardPerks";
import { CardPhotos } from "./CardPhotos";
import type { CardChoice, CardProduct } from "@/lib/data/products";

/** Everything a product card needs, whatever list it comes from. */
export type ProductCardData = {
  url: string;
  handle: string;
  title: string;
  vendor?: string;
  image: { url: string; width?: number; height?: number } | null;
  /** All photo URLs; with 2 or more the card shows ‹ › arrows to flip through them. */
  images?: string[];
  price: number;
  compare: number;
  available: boolean;
  variantId: string | null;
  /** Stock of the default variant (null when not tracked). */
  quantity?: number | null;
  /** Has flavours / options to pick, so the card links to the product page instead. */
  needsChoice?: boolean;
  rating?: { avg: number; count: number } | null;
  /** Options + variants, picked right on the card. */
  choice?: CardChoice | null;
  /** Nicotine strengths to pick (added to the cart line). */
  strengths?: string[];
};

export type CardBadge = { label: string; kind?: "top" | "deal" | "soldout" | "plain"; icon?: "trophy" | "star" | "fire" };

const ICONS = {
  trophy: <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  star: <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />,
  fire: <path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2 3 0-3 .5-5.5 1-8.5Z" />,
};

/**
 * The one product card used across the shop (home sliders, collections, recommendations, wishlist, blog).
 * Tinted image panel, badge, wishlist, brand, title, real rating/stock, price + saving, qty + add to cart.
 */
export function ProductCard({
  p,
  money,
  index = 0,
  badge,
  lowStock = 5,
  addLabel = "Add to Cart",
  chooseLabel = "Select Options",
  soldOutLabel = "Sold out",
  extra,
  eager = false,
  sizes = "(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 340px",
  showShip = true,
}: {
  p: ProductCardData;
  money: (n: number) => string;
  /** Position in the list: picks the panel colour (4 tints that repeat). */
  index?: number;
  /** Top-left label; defaults to "-X% Off" on discounted products. */
  badge?: CardBadge | null;
  /** "Only X left" shows at or below this stock (0 turns it off). */
  lowStock?: number;
  addLabel?: string;
  chooseLabel?: string;
  soldOutLabel?: string;
  /** Extra line under the title (colour dots, a key spec…). */
  extra?: ReactNode;
  eager?: boolean;
  sizes?: string;
  showShip?: boolean;
}) {
  const hasCompare = p.compare > p.price;
  const pct = hasCompare ? Math.round(((p.compare - p.price) * 100) / p.compare) : 0;
  const lowLeft = lowStock > 0 && p.quantity != null && p.quantity > 0 && p.quantity <= lowStock ? p.quantity : 0;
  const b: CardBadge | null = !p.available
    ? { label: soldOutLabel || "Sold Out", kind: "soldout" }
    : badge !== undefined
      ? badge
      : hasCompare
        ? { label: `-${pct}% Off`, kind: "deal", icon: "fire" }
        : null;
  const r = p.rating;
  return (
    <article className={`vp-bsx-card vp-bsx-card--t${index % 4}${!p.available ? " is-soldout-card" : ""}`}>
      <div className="vp-bsx-card__media">
        {b && (
          <span className={`vp-bsx-card__badge${b.kind === "top" ? " is-top" : b.kind === "deal" ? " is-deal" : b.kind === "soldout" ? " is-soldout" : ""}`}>
            {b.icon && (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {ICONS[b.icon]}
              </svg>
            )}
            {b.label}
          </span>
        )}
        <WishlistButton handle={p.handle} className="vp-bsx-card__wish">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>
        </WishlistButton>
        {p.images && p.images.length > 1 ? (
          <CardPhotos href={p.url} images={p.images} title={p.title} eager={eager} sizes={sizes} />
        ) : (
        <Link href={p.url} className="vp-bsx-card__img" tabIndex={-1} aria-hidden="true">
          <span className="vp-bsx-card__halo" />
          {p.image ? (
            <ShopImage src={p.image.url} width={600} alt="" loading={eager ? "eager" : "lazy"} sizes={sizes} imgWidth={p.image.width} imgHeight={p.image.height} />
          ) : (
            <PlaceholderSvg name="product-1" className="w-full h-full" />
          )}
        </Link>
        )}
      </div>

      <div className="vp-bsx-card__body">
        {p.vendor && <span className="vp-bsx-card__vendor">{p.vendor}</span>}
        <h3 className="vp-bsx-card__title">
          <Link href={p.url}>{p.title}</Link>
        </h3>
        {r && r.count > 0 && (
          <div className="vp-bsx-card__rating" aria-label={`Rated ${r.avg.toFixed(1)} out of 5 from ${r.count} reviews`}>
            <span className="vp-bsx-card__stars" style={{ ["--r" as string]: `${(r.avg / 5) * 100}%` }} aria-hidden="true">★★★★★</span>
            <b>{r.avg.toFixed(1)}</b>
            <span>({r.count} {r.count === 1 ? "review" : "reviews"})</span>
          </div>
        )}
        {extra}
        {!p.available ? (
          <p className="vp-bsx-card__status is-out">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></svg>
            <CardText k="soldOutLabel" fallback={soldOutLabel} />
          </p>
        ) : lowLeft ? (
          <p className="vp-bsx-card__status is-low">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{ICONS.fire}</svg>
            Only {lowLeft} left
          </p>
        ) : (
          <p className="vp-bsx-card__status is-in">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            In stock
          </p>
        )}
        {p.available && p.choice && !p.needsChoice ? (
          <CardChoiceBuy
            title={p.title}
            label={addLabel}
            soldOutLabel={soldOutLabel}
            options={p.choice.options}
            strengths={p.strengths}
            base={{ now: money(p.price), was: hasCompare ? money(p.compare) : "", save: hasCompare ? money(p.compare - p.price) : "" }}
            variants={p.choice.variants.map((x) => {
              const off = x.compareAtPrice > x.price;
              return { id: x.id, opts: x.opts, available: x.available, quantity: x.quantity, now: money(x.price), was: off ? money(x.compareAtPrice) : "", save: off ? money(x.compareAtPrice - x.price) : "" };
            })}
          />
        ) : (
          <div className="vp-bsx__buybox">
            <div className="vp-bsx-card__price">
              <span className="vp-bsx-card__now">{money(p.price)}</span>
              {hasCompare && <span className="vp-bsx-card__was">{money(p.compare)}</span>}
              {hasCompare && <span className="vp-bsx-card__save">Save {money(p.compare - p.price)}</span>}
            </div>
            {p.available && p.needsChoice ? (
              <Link href={p.url} className="vp-bsx__add vp-bsx__add--full">
                <CardText k="chooseLabel" fallback={chooseLabel} />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            ) : p.available && p.variantId ? (
              <CardBuy variantId={p.variantId} title={p.title} label={addLabel} max={p.quantity} />
            ) : (
              <span className="vp-bsx__add is-disabled"><CardText k="soldOutLabel" fallback={soldOutLabel} /></span>
            )}
          </div>
        )}
        {showShip && <CardPerks />}
      </div>
    </article>
  );
}

/** True when the card can't sell it directly: flavours from the Flavours list are picked on the product page. */
export function cardNeedsChoice(x: CardProduct): boolean {
  const f = x.metafields["vape.flavors"];
  return Array.isArray(f) && f.length > 0;
}

/** Nicotine strengths set on the product (admin product editor). */
export function cardStrengths(x: CardProduct): string[] {
  const n = x.metafields["vape.nicotine_options"];
  return Array.isArray(n) ? n.map((v) => String(v).trim()).filter(Boolean) : [];
}

/** Card data from the shared `CardProduct` list type. */
export function fromCardProduct(x: CardProduct, needsChoice = cardNeedsChoice(x)): ProductCardData {
  return {
    url: x.url,
    handle: x.handle,
    title: x.title,
    vendor: x.vendor,
    image: x.image,
    images: (x.images ?? []).map((i) => i.url),
    price: x.price,
    compare: x.compareAtPrice,
    available: !!x.variant?.available,
    variantId: x.variant?.id ?? null,
    quantity: x.variant?.quantity ?? null,
    needsChoice,
    rating: x.rating,
    choice: x.choice,
    strengths: cardStrengths(x),
  };
}

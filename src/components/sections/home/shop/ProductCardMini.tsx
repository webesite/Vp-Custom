import Link from "next/link";
import type { CardProduct } from "@/lib/data/products";
import { ShopImage } from "@/components/ui/ShopImage";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { WishlistButton } from "@/components/wishlist/WishlistContext";

/** Compact storefront product card used by the shop-style home sections. */
export function ProductCardMini({
  product,
  money,
  addLabel,
  soldOutLabel = "Sold out",
  spec,
}: {
  product: CardProduct;
  money: (n: number) => string;
  addLabel: string;
  soldOutLabel?: string;
  /** Short key spec shown under the title (e.g. "1,600 mAh battery"). */
  spec?: string;
}) {
  const v = product.variant;
  const hasCompare = product.compareAtPrice > product.price;
  const pct = hasCompare ? Math.round(((product.compareAtPrice - product.price) * 100) / product.compareAtPrice) : 0;
  const lines = v?.available ? [{ merchandiseId: v.id, quantity: 1 }] : [];
  return (
    <article className="vp-card">
      <div className="vp-card__media">
        <Link href={product.url} className="vp-card__img" aria-label={product.title}>
          {product.image ? (
            <ShopImage src={product.image.url} width={600} alt={product.image.alt || product.title} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" imgWidth={product.image.width} imgHeight={product.image.height} />
          ) : (
            <PlaceholderSvg name="product-1" className="vp-card__ph" />
          )}
        </Link>
        {hasCompare && <span className="vp-card__badge">-{pct}%</span>}
        {!v?.available && <span className="vp-card__badge vp-card__badge--muted">{soldOutLabel}</span>}
        <WishlistButton handle={product.handle} className="vp-card__wish">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
        </WishlistButton>
      </div>
      <div className="vp-card__body">
        {product.rating && product.rating.count > 0 && (
          <div className="vp-card__rating" aria-label={`Rated ${product.rating.avg.toFixed(1)} out of 5`}>
            <span className="vp-card__stars" style={{ ["--vp-rating" as string]: `${(product.rating.avg / 5) * 100}%` }} aria-hidden="true">★★★★★</span>
            <span>({product.rating.count})</span>
          </div>
        )}
        <h3 className="vp-card__title">
          <Link href={product.url}>{product.title}</Link>
        </h3>
        {spec && <p className="vp-card__spec">{spec}</p>}
        <div className="vp-card__price">
          <span className="vp-card__now">{money(product.price)}</span>
          {hasCompare && <s className="vp-card__was">{money(product.compareAtPrice)}</s>}
        </div>
        {v?.available ? (
          <AddToCartButton lines={lines} ariaLabel={`Add ${product.title} to cart`} className="vp-card__atc">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
            {addLabel}
          </AddToCartButton>
        ) : (
          <span className="vp-card__atc vp-card__atc--off">{soldOutLabel}</span>
        )}
      </div>
    </article>
  );
}

/** Section header in the same style as the other home sections. */
export function ShopSectionHeader({ eyebrow, heading, subheading, action }: { eyebrow: string; heading: string; subheading?: string; action?: React.ReactNode }) {
  return (
    <div className="vp-shop-head">
      <div className="vp-shop-head__text">
        {eyebrow && <span className="vp-shop-head__eyebrow">{eyebrow}</span>}
        {heading && <h2 className="vp-shop-head__title">{heading}</h2>}
        {subheading && <p className="vp-shop-head__sub" dangerouslySetInnerHTML={{ __html: subheading }} />}
      </div>
      {action}
    </div>
  );
}

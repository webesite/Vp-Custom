import type { CardProduct } from "@/lib/data/products";
import { ProductCard, fromCardProduct } from "@/components/product/ProductCard";

/** Product card for the shop-style home sections (the shared ProductCard, with an optional key spec line). */
export function ProductCardMini({
  product,
  money,
  addLabel,
  soldOutLabel = "Sold out",
  spec,
  index = 0,
}: {
  product: CardProduct;
  money: (n: number) => string;
  addLabel: string;
  soldOutLabel?: string;
  /** Short key spec shown under the title (e.g. "1,600 mAh battery"). */
  spec?: string;
  index?: number;
}) {
  return (
    <ProductCard
      p={fromCardProduct(product)}
      money={money}
      index={index}
      addLabel={addLabel}
      soldOutLabel={soldOutLabel}
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
      extra={spec ? <p className="vp-bsx-card__spec">{spec}</p> : undefined}
    />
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

import Link from "next/link";
import type { SectionProps } from "../index";
import { linkUrl, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { ShopImage } from "@/components/ui/ShopImage";
import { ShopSectionHeader } from "./shop/ProductCardMini";

const STYLES = new Set(["dark", "brand", "rose"]);

/** Two (or three) wide collection banners with the collection's own product images. */
export default async function PromoBanners({ section }: SectionProps) {
  const s = section.settings;
  const slots = [1, 2, 3].map((n) => ({ n, handle: refHandle(str(s, `banner_${n}_collection`)) })).filter((b) => b.handle);
  const results = await Promise.all(slots.map((b) => getCollectionProducts(b.handle, 50)));
  const countLabel = str(s, "count_label", "products");
  const banners = slots
    .map((b, k) => ({ ...b, ...results[k] }))
    .filter((b) => b.collection)
    .map((b) => {
      const imgs = b.products.filter((p) => p.image).slice(0, 2);
      const style = str(s, `banner_${b.n}_style`, b.n === 1 ? "dark" : "rose");
      return {
        n: b.n,
        href: linkUrl(str(s, `banner_${b.n}_url`), b.collection!.url),
        eyebrow: str(s, `banner_${b.n}_eyebrow`) || `${b.products.length} ${countLabel}`,
        title: str(s, `banner_${b.n}_title`) || b.collection!.title,
        text: str(s, `banner_${b.n}_text`) || b.collection!.description,
        cta: str(s, `banner_${b.n}_cta`, "Shop now"),
        style: STYLES.has(style) ? style : "dark",
        image: str(s, `banner_${b.n}_image`),
        imgs,
      };
    });
  if (!banners.length) return null;
  return (
    <section className={`vp-shop vp-shop--white${str(s, "heading") ? "" : " vp-shop--tight"}`}>
      <div className="vp-shop__inner">
        {str(s, "heading") && <ShopSectionHeader eyebrow={str(s, "eyebrow")} heading={str(s, "heading")} subheading={str(s, "subheading")} />}
        <div className={`vp-promos vp-promos--${banners.length}`}>
          {banners.map((b) => (
            <Link key={b.n} href={b.href} className={`vp-promo vp-promo--${b.style}`}>
              <div className="vp-promo__text">
                <span className="vp-promo__eyebrow">{b.eyebrow}</span>
                <h3 className="vp-promo__title">{b.title}</h3>
                {b.text && <p className="vp-promo__desc">{b.text}</p>}
                <span className="vp-promo__cta">
                  {b.cta}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                </span>
              </div>
              <div className="vp-promo__art" aria-hidden="true">
                {b.image ? (
                  <ShopImage src={b.image} width={800} alt="" className="vp-promo__img vp-promo__img--solo" />
                ) : (
                  b.imgs.map((p, i) => (
                    <ShopImage key={p.id} src={p.image!.url} width={600} alt="" className={`vp-promo__img vp-promo__img--${i + 1}`} imgWidth={p.image!.width} imgHeight={p.image!.height} />
                  ))
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

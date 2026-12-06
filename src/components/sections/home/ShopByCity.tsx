import Link from "next/link";
import type { SectionProps } from "../index";
import { refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { ShopImage } from "@/components/ui/ShopImage";
import { ShopSectionHeader } from "./shop/ProductCardMini";

/** City collection cards (e.g. Dubai / Abu Dhabi / Sharjah) with a product image stack. */
export default async function ShopByCity({ section }: SectionProps) {
  const s = section.settings;
  const slots = [1, 2, 3, 4].map((n) => ({ n, handle: refHandle(str(s, `city_${n}_collection`)) })).filter((c) => c.handle);
  const results = await Promise.all(slots.map((c) => getCollectionProducts(c.handle, 50)));
  const countLabel = str(s, "count_label", "products");
  const icon = str(s, "icon", "pin");
  const cards = slots
    .map((c, k) => ({ ...c, ...results[k] }))
    .filter((c) => c.collection)
    .map((c) => ({
      n: c.n,
      url: c.collection!.url,
      label: str(s, `city_${c.n}_label`) || c.collection!.title,
      count: c.products.length,
      // each card starts further into the list, so cities sharing products still look different
      imgs: (() => {
        const withImg = c.products.filter((p) => p.image);
        const start = withImg.length > 3 ? ((c.n - 1) * 3) % withImg.length : 0;
        return withImg.slice(start).concat(withImg.slice(0, start)).slice(0, 3);
      })(),
    }));
  if (!cards.length) return null;
  return (
    <section className="vp-shop vp-shop--soft">
      <div className="vp-shop__inner">
        <ShopSectionHeader eyebrow={str(s, "eyebrow")} heading={str(s, "heading")} subheading={str(s, "subheading")} />
        <div className={`vp-cities vp-cities--${cards.length}`}>
          {cards.map((c) => (
            <Link key={c.n} href={c.url} className="vp-city">
              <div className="vp-city__stack" aria-hidden="true">
                {c.imgs.map((p, i) => (
                  <span key={p.id} className={`vp-city__thumb vp-city__thumb--${i + 1}`}>
                    <ShopImage src={p.image!.url} width={300} alt="" imgWidth={p.image!.width} imgHeight={p.image!.height} />
                  </span>
                ))}
              </div>
              <div className="vp-city__text">
                <span className="vp-city__pin" aria-hidden="true">
                  {icon === "tag" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></svg>
                  )}
                </span>
                <div>
                  <h3 className="vp-city__title">{c.label}</h3>
                  <span className="vp-city__count">{c.count} {countLabel}</span>
                </div>
                <span className="vp-city__go" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

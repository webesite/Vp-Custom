import Link from "next/link";
import type { SectionProps } from "../index";
import { imageUrl, linkUrl, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { ShopImage } from "@/components/ui/ShopImage";

const BGS = new Set(["mint", "teal", "lime", "dark"]);
const BTNS = new Set(["green", "dark", "orange", "red"]);

/** Big brand cards: heading, subtitle and button on top, the brand's kits fanned out along the bottom. */
export default async function BrandCards({ section }: SectionProps) {
  const s = section.settings;
  const slots = [1, 2, 3]
    .map((n) => ({ n, handle: refHandle(str(s, `card_${n}_collection`)), title: str(s, `card_${n}_title`) }))
    .filter((c) => c.handle || c.title);
  const results = await Promise.all(
    slots.map((c) => (c.handle ? getCollectionProducts(c.handle, 6).catch(() => null) : Promise.resolve(null))),
  );
  const cards = slots
    .map((c, k) => {
      const r = results[k];
      const photo = str(s, `card_${c.n}_image`);
      const bg = str(s, `card_${c.n}_background`, c.n === 2 ? "teal" : "mint");
      const btn = str(s, `card_${c.n}_button_color`, c.n === 2 ? "orange" : "green");
      return {
        n: c.n,
        title: c.title || r?.collection?.title || "",
        subtitle: str(s, `card_${c.n}_subtitle`),
        button: str(s, `card_${c.n}_button`, "Shop now"),
        href: linkUrl(str(s, `card_${c.n}_link`), r?.collection?.url ?? "/collections/all"),
        bg: BGS.has(bg) ? bg : "mint",
        btn: BTNS.has(btn) ? btn : "green",
        photo: photo ? imageUrl(photo, 1200) : "",
        alt: str(s, `card_${c.n}_image_alt`) || c.title,
        kits: (r?.products ?? []).filter((p) => p.image?.url).slice(0, 5),
      };
    })
    .filter((c) => c.title);
  if (!cards.length) return null;
  return (
    <section className="vp-bk">
      <div className={`vp-bk__grid vp-bk__grid--${cards.length}`}>
        {cards.map((c) => (
          <Link key={c.n} href={c.href} className={`vp-bk__card vp-bk__card--${c.bg}`}>
            <span className="vp-bk__rings" aria-hidden="true" />
            <div className="vp-bk__txt">
              <h3 className="vp-bk__title">{c.title}</h3>
              {c.subtitle && <p className="vp-bk__sub">{c.subtitle}</p>}
              <span className={`vp-bk__btn vp-bk__btn--${c.btn}`}>{c.button}</span>
            </div>
            {c.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="vp-bk__photo" src={c.photo} alt={c.alt} loading="lazy" />
            ) : (
              <div className={`vp-bk__kits vp-bk__kits--${c.kits.length}`}>
                {c.kits.map((p, i) => (
                  <span key={p.handle} className="vp-bk__kit" style={{ ["--k" as string]: i - (c.kits.length - 1) / 2 }}>
                    <ShopImage src={p.image!.url} width={400} alt={p.title} sizes="160px" />
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

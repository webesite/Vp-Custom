import Link from "next/link";
import type { SectionProps } from "../index";
import { imageUrl, linkUrl, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { ShopImage } from "@/components/ui/ShopImage";

type Art = "kits" | "liquid" | "pods";
const ARTS = new Set<Art>(["kits", "liquid", "pods"]);
const DEFAULTS: Record<number, { title: string; art: Art }> = {
  1: { title: "Pod System Kits", art: "kits" },
  2: { title: "Vape E-Liquids", art: "liquid" },
  3: { title: "Refillable Pods", art: "pods" },
};

/** Drawn stand-ins for a category with no product photos yet: a row of e-liquid bottles or pod cartridges. */
function CategoryArt({ art }: { art: Art }) {
  const tints = ["#0f9b6c", "#e3262f", "#f59e0b", "#6366f1", "#14b8a6", "#ec4899", "#18181b"];
  if (art === "liquid") {
    return (
      <svg className="vp-cat__art" viewBox="0 0 420 170" aria-hidden="true">
        {tints.map((c, i) => {
          const x = 18 + i * 56;
          const h = i % 2 ? 128 : 140;
          return (
            <g key={c} transform={`translate(${x} ${170 - h})`}>
              <rect x="13" y="0" width="18" height="22" rx="4" fill="#18181b" />
              <rect x="9" y="18" width="26" height="10" rx="3" fill="#27272a" />
              <rect x="0" y="26" width="44" height={h - 26} rx="9" fill="#fff" stroke="#e4e4e7" />
              <rect x="0" y={44} width="44" height={h - 70} rx="3" fill={c} opacity=".92" />
              <rect x="7" y={54} width="30" height="5" rx="2.5" fill="#fff" opacity=".85" />
              <rect x="7" y={64} width="20" height="4" rx="2" fill="#fff" opacity=".6" />
            </g>
          );
        })}
      </svg>
    );
  }
  return (
    <svg className="vp-cat__art" viewBox="0 0 420 170" aria-hidden="true">
      {tints.slice(0, 6).map((c, i) => {
        const x = 22 + i * 66;
        const h = i % 2 ? 118 : 134;
        return (
          <g key={c} transform={`translate(${x} ${170 - h})`}>
            <rect x="14" y="0" width="26" height="22" rx="7" fill="#18181b" />
            <rect x="2" y="18" width="50" height={h - 18} rx="12" fill={c} opacity=".9" />
            <rect x="9" y="30" width="36" height={h - 60} rx="8" fill="#fff" opacity=".28" />
            <rect x="2" y={h - 22} width="50" height="22" rx="8" fill="#18181b" opacity=".85" />
          </g>
        );
      })}
    </svg>
  );
}

/** "Shop by category": a heading like Best Sellers, then one dark card per category with its products on a light shelf. */
export default async function CategoryCards({ section }: SectionProps) {
  const s = section.settings;
  const slots = [1, 2, 3].map((n) => ({ n, handle: refHandle(str(s, `card_${n}_collection`)) }));
  const results = await Promise.all(
    slots.map((c) => (c.handle ? getCollectionProducts(c.handle, 6).catch(() => null) : Promise.resolve(null))),
  );
  const cards = slots
    .map((c, k) => {
      const r = results[k];
      const d = DEFAULTS[c.n];
      const art = str(s, `card_${c.n}_art`, d.art) as Art;
      const photo = str(s, `card_${c.n}_image`);
      return {
        n: c.n,
        title: str(s, `card_${c.n}_title`, d.title),
        button: str(s, `card_${c.n}_button`, "Shop now"),
        href: linkUrl(str(s, `card_${c.n}_link`), r?.collection?.url ?? "/collections/all"),
        photo: photo ? imageUrl(photo, 900) : "",
        alt: str(s, `card_${c.n}_image_alt`) || "",
        art: ARTS.has(art) ? art : d.art,
        kits: (r?.products ?? []).filter((p) => p.image?.url).slice(0, 5),
      };
    })
    .filter((c) => c.title && str(s, `card_${c.n}_hide`) !== "true");
  if (!cards.length) return null;
  const eyebrow = str(s, "eyebrow");
  const heading = str(s, "heading", "Shop by Category");
  const subtitle = str(s, "subtitle");

  return (
    <section className="vp-bsx vp-cat">
      <div className="vp-bsx__inner">
        <header className="vp-bsx__head">
          {eyebrow && <span className="vp-bsx__eyebrow">{eyebrow}</span>}
          <h2 className="vp-bsx__title">{heading}</h2>
          <span className="vp-bsx__bar" aria-hidden="true" />
          {subtitle && <p className="vp-bsx__sub">{subtitle}</p>}
        </header>
        <div className={`vp-cat__grid vp-cat__grid--${cards.length}`}>
          {cards.map((c) => (
            <Link key={c.n} href={c.href} className="vp-cat__card">
              <span className="vp-cat__top">
                <h3 className="vp-cat__title">{c.title}</h3>
                <span className="vp-cat__btn">
                  {c.button}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </span>
              <span className="vp-cat__shelf">
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="vp-cat__photo" src={c.photo} alt={c.alt} loading="lazy" />
                ) : c.kits.length >= 2 ? (
                  <span className="vp-cat__kits">
                    {c.kits.map((p, i) => (
                      <span key={p.id} className="vp-cat__kit" style={{ ["--k" as string]: i - (c.kits.length - 1) / 2 }}>
                        <ShopImage src={p.image!.url} width={400} alt={p.title} sizes="160px" />
                      </span>
                    ))}
                  </span>
                ) : (
                  <CategoryArt art={c.art} />
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

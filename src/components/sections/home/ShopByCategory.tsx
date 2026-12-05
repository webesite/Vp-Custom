import Link from "next/link";
import type { SectionProps } from "../index";
import { assetUrl, linkUrl, str } from "@/lib/theme/settings";
import { getContentItems, getSiteSettings } from "@/lib/data/site-config";
import { ShopImage } from "@/components/ui/ShopImage";
import { SmokeOverlay } from "@/components/ui/SmokeOverlay";

const IMG_CLS = "absolute inset-0 w-full h-full object-cover transition-transform duration-[500ms] ease-out group-hover:scale-[1.08]";

/** sections/shop-by-category.liquid */
export default async function ShopByCategory({ section }: SectionProps) {
  const s = section.settings;
  const [showcase, site] = await Promise.all([
    getContentItems("showcase_card").catch(() => []),
    getSiteSettings().catch(() => null),
  ]);
  const tiles = site?.home?.categoryTiles ?? [];
  const cards = [
    { n: 1, fallback: "cat-devices.png", border: "border-zinc-200" },
    { n: 2, fallback: "cat-pods.png", border: "border-brand/30" },
  ];
  return (
    <section className="py-12 sm:py-16 lg:py-24 transition-colors duration-500 bg-white">
      <div className="max-w-7xl mx-auto px-6 text-left">
        <div className="space-y-3 mb-8 sm:mb-12 text-center lg:text-left">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{str(s, "eyebrow")}</span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map(({ n, fallback, border }, idx) => {
            const tile = tiles[idx];
            const cardItem = showcase[idx];
            const title = tile?.title?.trim() || cardItem?.fields.title?.trim() || str(s, `card_${n}_title`);
            const desc = tile?.subtitle?.trim() || str(s, `card_${n}_desc`);
            const count = cardItem?.fields.badge?.trim() || str(s, `card_${n}_count`);
            const image = cardItem?.files.image || cardItem?.fields.image_url?.trim() || str(s, `card_${n}_image`);
            const href = tile?.collection?.trim()
              ? `/collections/${tile.collection.trim()}`
              : linkUrl(str(s, `card_${n}_url`), "/collections/all");
            return (
              <Link
                key={n}
                href={href}
                className={`group relative rounded-3xl border ${border} cursor-pointer transition-all duration-300 overflow-hidden flex flex-col justify-end min-h-[340px] sm:min-h-[460px] bg-zinc-900 hover:-translate-y-1.5 no-underline`}
              >
                {image ? (
                  <ShopImage src={image} width={1200} alt={title} className={IMG_CLS} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={assetUrl(fallback)} alt={title} className={IMG_CLS} loading="lazy" width="1200" height="900" />
                )}
                <SmokeOverlay />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/0"></div>
                <span className="absolute top-4 left-4 z-10 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border backdrop-blur-md bg-black/50 border-white/20 text-white shadow-sm">
                  {count}
                </span>
                <div className="relative z-10 p-6 sm:p-7 flex flex-col gap-2">
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-black text-white">{title}</h3>
                    <p className="text-sm font-light leading-relaxed text-white/70">{desc}</p>
                  </div>
                  <div className="pt-5">
                    <div className="relative w-full flex items-center justify-between px-5 py-3.5 rounded-xl overflow-hidden group/btn bg-white/95 backdrop-blur-sm transition-all duration-300 group-hover:shadow-lg">
                      <div className="absolute inset-0 bg-brand -translate-x-full group-hover/btn:translate-x-0 transition-transform duration-500 ease-out z-0"></div>
                      <span className="relative z-10 text-[11px] font-black uppercase tracking-widest text-brand transition-colors duration-300 group-hover/btn:text-white">{str(s, "card_cta_label")}</span>
                      <div className="relative z-10 w-7 h-7 rounded-full flex items-center justify-center bg-brand text-white shadow-sm transition-all duration-500 group-hover/btn:bg-white group-hover/btn:text-brand group-hover/btn:scale-110 group-hover/btn:rotate-12">
                        <svg className="w-4 h-4 transition-transform group-hover/btn:translate-x-px" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

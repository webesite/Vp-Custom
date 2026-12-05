import Link from "next/link";
import type { SectionProps } from "../index";
import { assetUrl, num, refHandle, str } from "@/lib/theme/settings";
import { getProductsByHandles } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";
import { InlineParagraphs } from "@/components/ui/RichText";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { findHomeSection, resolveHomeSectionProducts } from "./home-sync";

const IMG = "absolute inset-0 w-full h-full object-contain p-5 sm:p-8 transition-transform duration-500 group-hover:scale-110";
const BTN = "w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand hover:scale-105 text-white shadow-lg hover:shadow-xl hover:shadow-brand/30";
const Bag = () => (
  <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
);
const Check = () => (
  <div className="flex-shrink-0 w-5 h-5 rounded flex items-center justify-center bg-brand/10 text-brand">
    <svg className="w-3 h-3 stroke-[3]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
  </div>
);

/** sections/accessories.liquid */
export default async function Accessories({ section }: SectionProps) {
  const s = section.settings;
  const handle = refHandle(str(s, "product"));
  const [fallbackProducts, fmt, homeSec] = await Promise.all([
    handle ? getProductsByHandles([handle]) : Promise.resolve([]),
    getMoneyFormats(),
    findHomeSection(["accessories", "tereaHeets"]),
  ]);
  const secProducts = await resolveHomeSectionProducts(homeSec);
  const product = secProducts[0] ?? fallbackProducts[0] ?? null;
  const eyebrow = homeSec?.fields.badge_text?.trim() || str(s, "eyebrow");
  const description = homeSec?.fields.subtitle?.trim() || str(s, "description");
  const variant = product?.variant ?? null;
  const cardUrl = product ? product.url : "/collections/all";
  let showDiscount = false;
  let discount = 0;
  if (product) {
    if (product.compareAtPrice > product.price) {
      showDiscount = true;
      discount = Math.round(((product.compareAtPrice - product.price) * 100) / product.compareAtPrice);
    }
  } else if (num(s, "product_discount") > 0) {
    showDiscount = true;
    discount = num(s, "product_discount");
  }
  const accent = str(s, "product_accent_color");

  return (
    <section className="accessories py-12 sm:py-16 lg:py-24 border-y transition-colors duration-500 bg-zinc-100 border-zinc-200">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-8 lg:px-12 text-left">
        <div className="rounded-[2rem] sm:rounded-[2.5rem] p-4 sm:p-8 lg:p-10 xl:p-12 transition-all duration-300 bg-white border border-zinc-200 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="flex flex-col justify-center space-y-6 lg:pr-8">
              <div className="flex justify-center lg:justify-start">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand/10 text-brand border border-brand/20">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  <span className="text-[10px] font-black tracking-widest uppercase">{eyebrow}</span>
                </div>
              </div>
              <h3 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-zinc-950 text-center lg:text-left">
                {str(s, "heading_line_1")} <br className="hidden sm:block" />
                <span className="text-brand">{str(s, "heading_line_2")}</span>
              </h3>
              <InlineParagraphs className="text-[13px] sm:text-[15px] font-medium leading-relaxed max-w-lg mx-auto lg:mx-0 text-center lg:text-left text-zinc-500" html={description} />
              <ul className="grid gap-3 pt-4">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex items-center gap-3 group">
                    <Check />
                    <span className="text-[13px] sm:text-sm font-bold tracking-wide text-zinc-800">{str(s, `bullet_${n}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="w-full flex justify-center lg:justify-end">
              <div className="w-full max-w-[380px] group relative flex flex-col justify-between rounded-3xl p-4 sm:p-6 border transition-all duration-300 hover:-translate-y-1 bg-white border-zinc-200 shadow-xl hover:shadow-2xl hover:border-zinc-300">
                <div className="flex justify-between items-start absolute top-5 left-5 right-5 z-10">
                  {showDiscount ? (
                    <span className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white rounded-md shadow-sm" style={{ backgroundColor: accent }}>-{discount}% OFF</span>
                  ) : (
                    <div></div>
                  )}
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-black shadow-sm bg-white">
                    <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" /></svg>
                    <span>{str(s, "product_rating")}</span>
                  </div>
                </div>

                <Link href={cardUrl} className="w-full h-64 rounded-2xl relative overflow-hidden flex items-center justify-center cursor-pointer transition-colors mb-5 mt-4 bg-zinc-50 no-underline">
                  {product?.image ? (
                    <ShopImage src={product.image.url} width={1000} alt={product.title} className={IMG} />
                  ) : str(s, "product_image") ? (
                    <ShopImage src={str(s, "product_image")} width={1000} alt={str(s, "product_title")} className={IMG} />
                  ) : product ? (
                    <PlaceholderSvg className="absolute inset-0 w-full h-full object-contain p-5 sm:p-8" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={assetUrl("juul1-charger.png")} alt={str(s, "product_title")} className={IMG} loading="lazy" width="1000" height="1000" />
                  )}
                </Link>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }}></span>
                    <span>{str(s, "product_badge")}</span>
                  </div>
                  <Link href={cardUrl} className="block text-lg font-black transition-colors cursor-pointer hover:underline text-zinc-900 no-underline">
                    {product ? product.title : str(s, "product_title")}
                  </Link>
                  <InlineParagraphs className="text-xs font-medium leading-relaxed text-zinc-500" html={str(s, "product_desc")} />
                </div>

                <div className="mt-6 pt-5 border-t border-zinc-100 space-y-4">
                  <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                    {product ? (
                      <>
                        <span className="text-2xl font-black tracking-tight text-zinc-900">{formatMoney(product.price, fmt.money)}</span>
                        {product.compareAtPrice > product.price && <span className="text-sm font-bold text-zinc-400 line-through">{formatMoney(product.compareAtPrice, fmt.money)}</span>}
                      </>
                    ) : (
                      <>
                        <span className="text-2xl font-black tracking-tight text-zinc-900">AED {str(s, "product_price")}</span>
                        {str(s, "product_original_price") && <span className="text-sm font-bold text-zinc-400 line-through">AED {str(s, "product_original_price")}</span>}
                      </>
                    )}
                  </div>
                  {product ? (
                    <div className="w-full">
                      <AddToCartButton
                        lines={variant?.available ? [{ merchandiseId: variant.id, quantity: 1 }] : []}
                        disabled={!variant?.available}
                        className={`${BTN} disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100`}
                      >
                        <Bag />
                        {variant?.available ? str(s, "cta_label") : "Sold out"}
                      </AddToCartButton>
                    </div>
                  ) : (
                    <Link href="/collections/all" className={`${BTN} no-underline`}>
                      <Bag />
                      {str(s, "cta_label")}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

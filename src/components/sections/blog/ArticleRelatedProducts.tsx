import type { SectionProps } from "../index";
import { str, num } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { getProductsByHandles, truncateWords } from "@/lib/data/products";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CartIcon, CardImage, EyeIcon, HeartIcon } from "@/components/product/CardIcons";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";

/** Tailwind needs the literal class names. */
const LG_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

/** sections/article-related-products.liquid — article.metafields.custom.blog_related_product; renders nothing when empty. */
export default async function ArticleRelatedProducts({ section, ctx }: SectionProps) {
  const s = section.settings;
  const handles = ctx?.article?.relatedProductHandles ?? [];
  if (!handles.length) return null;
  const products = await getProductsByHandles(handles);
  if (!products.length) return null;
  const fmt = await getMoneyFormats();
  return (
    <section className="pb-16 sm:pb-24 bg-zinc-50 text-zinc-900 text-left">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="pt-12 border-t border-zinc-200">
          {str(s, "heading") && <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950 font-outfit">{str(s, "heading")}</h2>}
          {str(s, "subheading") && <p className="mt-2 text-sm sm:text-base leading-relaxed text-zinc-500 max-w-xl">{str(s, "subheading")}</p>}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${LG_COLS[num(s, "columns_desktop", 4)] ?? "lg:grid-cols-4"} gap-6 mt-8`}>
            {products.map((rec) => {
              const lines = rec.variant ? [{ merchandiseId: rec.variant.id, quantity: 1 }] : [];
              return (
                <div key={rec.id} className="group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:border-zinc-300/80 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                  <div className="w-full aspect-square sm:aspect-auto sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center bg-zinc-50 border-zinc-100">
                    {rec.tags[0] && (
                      <span className="absolute top-3 left-3 z-10 border backdrop-blur-md text-[9px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-zinc-900/10 border-zinc-900/5 text-zinc-800">{rec.tags[0]}</span>
                    )}
                    <WishlistButton handle={rec.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-2.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                      <HeartIcon />
                    </WishlistButton>
                    <a href={rec.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                      {rec.image ? (
                        <CardImage url={rec.image.url} alt={rec.title} width={rec.image.width} height={rec.image.height} className="object-contain w-full h-full drop-shadow-xl" />
                      ) : (
                        <PlaceholderSvg className="w-full h-full" />
                      )}
                    </a>
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-center justify-center gap-3 pointer-events-none">
                      <a href={rec.url} aria-label={`View ${rec.title}`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><EyeIcon /></a>
                      {rec.available && (
                        <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${rec.title} to cart`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><CartIcon /></AddToCartButton>
                      )}
                    </div>
                  </div>
                  <div className="mt-5 space-y-2">
                    {rec.productType && <span className="block text-[10px] uppercase font-bold text-zinc-500 tracking-wider">{rec.productType}</span>}
                    <h3 className="text-base font-bold leading-snug min-h-[2.75rem] line-clamp-2 text-zinc-900">
                      <a href={rec.url} className="hover:text-success transition-colors no-underline">{rec.title}</a>
                    </h3>
                    <p className="text-[11px] sm:text-xs font-light leading-relaxed line-clamp-2 text-zinc-500">{truncateWords(rec.description, 18)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-zinc-100">
                    <span className="text-lg font-black text-zinc-950">{formatMoney(rec.price, fmt.money)}</span>
                    {rec.available ? (
                      <AddToCartButton quiet type="submit" lines={lines} className="flex items-center gap-1.5 font-bold text-[11px] sm:text-[10px] uppercase tracking-wider px-4 py-2.5 sm:py-2 rounded-full transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10">
                        <CartIcon className="w-3.5 h-3.5" />
                        {str(s, "buy_label")}
                      </AddToCartButton>
                    ) : (
                      <span className="flex items-center gap-1.5 font-bold text-[11px] sm:text-[10px] uppercase tracking-wider px-4 py-2.5 sm:py-2 rounded-full bg-zinc-100 text-zinc-400 cursor-not-allowed">{str(s, "sold_out_label")}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

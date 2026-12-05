import Link from "next/link";
import type { SectionProps } from "../index";
import { str, bool } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { getCollectionProducts, getProductsByHandles, truncateWords, type CardProduct } from "@/lib/data/products";
import { productRefHandles } from "@/lib/data/product";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CardRating } from "@/components/product/CardRating";
import { CartIcon, CardImage, EyeIcon, HeartIcon } from "@/components/product/CardIcons";

const FALLBACK_BADGES = ["Original Classic", "Fan Favorite", "Signature Blend", "Limited Edition"];
const DEMO_COLORS = ["#4B5563", "#9CA3AF", "#10B981", "#F59E0B", "#78716C", "#06B6D4", "#EF4444", "#374151", "#F6E5D1"];

/** sections/juul1-product-recommendations.liquid — custom.product_recommendations, else the first collection's products. */
export default async function ProductRecommendations({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const fmt = await getMoneyFormats();
  const relatedHandles = productRefHandles(product?.metafields["custom.related_products"]);
  const legacyHandles = productRefHandles(product?.metafields["custom.product_recommendations"]);
  let recs: CardProduct[] = await getProductsByHandles(relatedHandles.length ? relatedHandles : legacyHandles);
  if (!recs.length && bool(s, "enable_collection_fallback") && product?.firstCollection) {
    recs = (await getCollectionProducts(product.firstCollection.handle, 50)).products;
  }
  const list = recs.filter((r) => r.id !== product?.id);

  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900 text-left">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
        <div>
          <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-8 text-center text-zinc-950">{str(s, "heading")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {list.map((rec, count) => {
              const color = DEMO_COLORS[count % 9];
              const lines = rec.variant ? [{ merchandiseId: rec.variant.id, quantity: 1 }] : [];
              return (
                <div key={rec.id} className="group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:border-zinc-300/80 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                  <div className="w-full aspect-square sm:aspect-auto sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                    <span className="absolute top-3 left-3 z-10 border backdrop-blur-md text-[9px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-zinc-900/10 border-zinc-900/5 text-zinc-800">{rec.tags[0] || FALLBACK_BADGES[count % 4]}</span>
                    <WishlistButton handle={rec.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-2.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                      <HeartIcon />
                    </WishlistButton>
                    <Link href={rec.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                      {rec.image ? (
                        <CardImage url={rec.image.url} alt={rec.image.alt || rec.title} width={rec.image.width} height={rec.image.height} className="object-contain w-full h-full drop-shadow-xl" />
                      ) : (
                        <span className="w-10 h-36 rounded-md border border-zinc-200/50 flex flex-col items-center justify-between p-1 shadow-xl" style={{ backgroundColor: "#18181b", boxShadow: `0 10px 30px ${color}15` }}>
                          <span className="w-full h-10 rounded-sm border-b border-black/40 flex flex-col justify-end p-0.5" style={{ backgroundColor: `${color}20`, borderColor: `${color}40` }}>
                            <span className="block w-full h-3 bg-black/60 rounded-sm"></span>
                          </span>
                          <span className="block w-2.5 h-2.5 rounded-full shadow-lg" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}></span>
                          <span className="block w-full h-1 bg-zinc-800 rounded-full"></span>
                        </span>
                      )}
                    </Link>
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-center justify-center gap-3 pointer-events-none">
                      <Link href={rec.url} aria-label={`View ${rec.title}`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><EyeIcon /></Link>
                      {rec.available && (
                        <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${rec.title} to cart`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><CartIcon /></AddToCartButton>
                      )}
                    </div>
                    <div className="flex sm:hidden absolute bottom-3 right-3 z-10 gap-2">
                      <Link href={rec.url} aria-label={`View ${rec.title}`} className="p-2.5 rounded-full bg-white/95 text-zinc-900 border border-zinc-200 shadow-md cursor-pointer"><EyeIcon /></Link>
                      {rec.available && (
                        <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${rec.title} to cart`} className="p-2.5 rounded-full bg-zinc-950 text-white shadow-md cursor-pointer"><CartIcon /></AddToCartButton>
                      )}
                    </div>
                  </div>
                  <div className="mt-5 space-y-2 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-between">
                      <CardRating rating={rec.rating} />
                      <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">{rec.productType || "pods"}</span>
                    </div>
                    <h3 className="text-base font-bold leading-snug min-h-[2.75rem] line-clamp-2 transition-colors text-zinc-900">
                      <Link href={rec.url} className="hover:text-success cursor-pointer">{rec.title}</Link>
                    </h3>
                    <p className="text-[11px] sm:text-xs font-light leading-relaxed line-clamp-2 text-zinc-500">{truncateWords(rec.description, 18)}</p>
                  </div>
                  <div className="flex items-center justify-center gap-3 sm:justify-between pt-4 mt-4 border-t border-zinc-100">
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
            {list.length === 0 && <p className="col-span-full text-sm font-light text-center text-zinc-500">{str(s, "empty_text")}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

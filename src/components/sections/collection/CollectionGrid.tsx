import Link from "next/link";
import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { handleize, paginate } from "@/lib/data/collection";
import { truncateWords } from "@/lib/data/products";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CardRating } from "@/components/product/CardRating";
import { CartIcon, CardImage, EyeIcon, HeartIcon } from "@/components/product/CardIcons";
import { defaultPaginationHtml } from "@/components/ui/DefaultPagination";
import { GridFilter } from "./GridFilter";
import { DEMO, type GridVariant } from "./grid-demo";

const CARD = "group relative flex flex-col justify-between rounded-3xl p-5 border transition-all duration-300 bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:border-zinc-300/80 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)]";
const TAB = "j1-tab whitespace-nowrap text-xs uppercase tracking-widest font-bold px-6 py-3 rounded-full border transition-all duration-300 cursor-pointer bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 shadow-sm";
const BADGE = "absolute top-3 left-3 z-10 border backdrop-blur-md text-[9px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-zinc-900/10 border-zinc-900/5 text-zinc-800";
const BUY = "flex items-center gap-1.5 font-bold text-[11px] sm:text-[10px] uppercase tracking-wider px-4 py-2.5 sm:py-2 rounded-full transition-all duration-300 cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md shadow-zinc-950/10";
const FALLBACK_BADGES = ["Smart Gen 2", "Many Flavors", "Premium Kit", "Original Accessories"];

/** CSS device mock used when a product has no image (and by the demo catalog). */
function DeviceMock({ color, variant, className = "" }: { color: string; variant: GridVariant; className?: string }) {
  return (
    <span className={`w-10 h-36 rounded-md border border-zinc-200/50 flex flex-col items-center justify-between p-1 shadow-xl${className}`} style={{ backgroundColor: "#18181b", boxShadow: `0 10px 30px ${color}15` }}>
      <span className="w-full h-10 rounded-sm border-b border-black/40 flex flex-col justify-end p-0.5" style={{ backgroundColor: `${color}20`, borderColor: `${color}40` }}>
        <span className="block w-full h-3 bg-black/60 rounded-sm"></span>
      </span>
      {variant === "juul1" ? (
        <span className="block w-2.5 h-2.5 rounded-full shadow-lg" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}></span>
      ) : (
        <span className="flex flex-col gap-0.5 justify-center items-center">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`block w-1.5 h-1.5 rounded-full shadow-lg${i ? " opacity-40" : ""}`} style={{ backgroundColor: color, boxShadow: `0 0 5px ${color}` }}></span>
          ))}
        </span>
      )}
      <span className="block w-full h-1 bg-zinc-800 rounded-full"></span>
    </span>
  );
}

function FloatingDevice({ variant }: { variant: GridVariant }) {
  return (
    <div className="hidden md:flex justify-end items-end w-72 mr-28 -mb-6 mt-8">
      <div className="relative pointer-events-none j1-float">
        <div className="rotate-[20deg] relative origin-bottom">
          <div className="absolute -top-7 -right-14 z-30 w-16 h-16 bg-gradient-to-br from-brand to-brand-dark rounded-full flex flex-col items-center justify-center border-2 border-white/80 shadow-[0_10px_20px_color-mix(in_srgb,var(--color-brand)_50%,transparent)] text-white font-black leading-none -rotate-[15deg]">
            <span className="text-lg tracking-tighter">100%</span>
            <span className="text-[7px] uppercase tracking-widest mt-0.5 opacity-90">Authentic</span>
          </div>
          {variant === "juul1" ? (
            <div className="relative w-16 h-56 rounded bg-zinc-800 shadow-2xl border border-white/10 flex flex-col items-center">
              <div className="absolute -top-8 w-16 h-14 bg-zinc-900 border-x border-t border-zinc-700 flex flex-col overflow-hidden items-center">
                <div className="w-full h-11 bg-gradient-to-b from-brand/20 to-transparent"></div>
                <div className="w-0 h-0 border-l-[32px] border-l-transparent border-r-[32px] border-r-transparent border-t-[11px] border-t-zinc-900"></div>
              </div>
              <div className="absolute top-14 w-full flex justify-center">
                <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,1)]"></div>
              </div>
              <div className="absolute bottom-8 font-black text-[10px] text-zinc-500 tracking-widest uppercase">JUUL</div>
            </div>
          ) : (
            <div className="relative w-16 h-56 rounded-xl bg-gradient-to-b from-[#333] to-[#111] shadow-2xl border border-white/10 flex flex-col items-center">
              <div className="absolute -top-9 w-14 h-12 bg-zinc-900 rounded-t-lg border-x border-t border-zinc-700 flex justify-center overflow-hidden">
                <div className="w-full h-full bg-gradient-to-b from-brand/20 to-transparent"></div>
              </div>
              <div className="absolute bottom-16 w-full px-2 flex justify-center">
                <div className="w-3.5 h-20 rounded-full bg-black/60 flex flex-col justify-center items-center gap-2.5 py-1">
                  <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,1)]"></div>
                  <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,1)]"></div>
                  <div className="w-2 h-2 rounded-full bg-white/20"></div>
                  <div className="w-2 h-2 rounded-full bg-white/20"></div>
                </div>
              </div>
              <div className="absolute bottom-5 font-black text-[9px] text-zinc-500 tracking-widest uppercase">JUUL</div>
            </div>
          )}
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${variant === "juul1" ? "w-44 h-44" : "w-52 h-52"} bg-brand/20 blur-2xl -z-10 rounded-full`}></div>
        </div>
      </div>
    </div>
  );
}

/** sections/juul1-collection-grid.liquid + juul2-collection-grid.liquid */
async function CollectionGrid({ section, ctx, variant }: SectionProps & { variant: GridVariant }) {
  const s = section.settings;
  const collection = ctx?.collection;
  const hasProducts = Boolean(collection && collection.productsCount > 0);
  const demo = DEMO[variant];
  const fmt = await getMoneyFormats();
  const money = (n: number) => formatMoney(n, fmt.money);
  const Heading = (str(s, "heading_tag") || "h1") as "h1" | "h2";
  const pg = hasProducts ? paginate(collection!.allProducts, ctx?.page ?? 1, 24) : null;
  const allUrl = "/collections/all";

  return (
    <section className="pt-32 pb-20 bg-zinc-50 text-zinc-900 text-left" data-juul1-grid>
      <GridFilter />
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-8 flex flex-col md:flex-row justify-between items-center md:items-end relative z-10">
          <div className="text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-brand">{str(s, "eyebrow")}</span>
            <Heading className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-2 text-zinc-950">{str(s, "heading") || collection?.title}</Heading>
          </div>
          <FloatingDevice variant={variant} />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-zinc-200">
          <div className="relative min-w-0">
            <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide" role="tablist" aria-label="Filter products">
              <button type="button" data-j1-filter="all" className={TAB.replace("j1-tab ", "j1-tab is-active ")}>{str(s, "all_label")}</button>
              {hasProducts
                ? collection!.allTypes.map((type) => (
                    <button key={type} type="button" data-j1-filter={handleize(type)} className={TAB}>{type}</button>
                  ))
                : demo.tabLabels.map((label, i) => (
                    <button key={label} type="button" data-j1-filter={demo.tabTypes[i]} className={TAB}>{label}</button>
                  ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-zinc-50 to-transparent sm:hidden" aria-hidden="true"></div>
          </div>
          <p className="whitespace-nowrap text-xs font-bold uppercase tracking-widest px-2 text-zinc-400">
            <span data-j1-count>{hasProducts ? collection!.productsCount : demo.names.length}</span> items
          </p>
        </div>

        {pg ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-j1-cards>
              {pg.items.map((product, idx) => {
                const color = demo.colors[idx % 9];
                const lines = product.variant ? [{ merchandiseId: product.variant.id, quantity: 1 }] : [];
                const badge = product.tags[0] || (variant === "juul2" ? FALLBACK_BADGES[idx % 4] : "");
                return (
                  <div key={product.id} className={CARD} data-j1-card data-j1-type={handleize(product.productType)}>
                    <div className="w-full aspect-square sm:aspect-auto sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                      {(variant === "juul2" || product.tags[0]) && <span className={BADGE}>{badge}</span>}
                      <WishlistButton handle={product.handle} className="j1-wishlist-btn absolute top-3 right-3 z-10 p-2.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                        <HeartIcon />
                      </WishlistButton>
                      <Link href={product.url} className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]">
                        {product.image ? (
                          <CardImage url={product.image.url} alt={product.image.alt || product.title} width={product.image.width} height={product.image.height} className="object-contain w-full h-full drop-shadow-xl" />
                        ) : (
                          <DeviceMock color={color} variant={variant} />
                        )}
                      </Link>
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-center justify-center gap-3 pointer-events-none">
                        <Link href={product.url} aria-label={`View ${product.title}`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><EyeIcon /></Link>
                        {product.available && (
                          <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${product.title} to cart`} className="pointer-events-auto p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><CartIcon /></AddToCartButton>
                        )}
                      </div>
                      <div className="flex sm:hidden absolute bottom-3 right-3 z-10 gap-2">
                        <Link href={product.url} aria-label={`View ${product.title}`} className="p-2.5 rounded-full bg-white/95 text-zinc-900 border border-zinc-200 shadow-md cursor-pointer"><EyeIcon /></Link>
                        {product.available && (
                          <AddToCartButton quiet type="submit" lines={lines} ariaLabel={`Add ${product.title} to cart`} className="p-2.5 rounded-full bg-zinc-950 text-white shadow-md cursor-pointer"><CartIcon /></AddToCartButton>
                        )}
                      </div>
                    </div>
                    <div className="mt-5 space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-between">
                        <CardRating rating={product.rating} />
                        <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">{product.productType || "pods"}</span>
                      </div>
                      <h3 className="text-base font-bold leading-snug min-h-[2.75rem] line-clamp-2 transition-colors text-zinc-900">
                        <Link href={product.url} className="transition-colors cursor-pointer vp-hover-red">{product.title}</Link>
                      </h3>
                      <p className="text-[11px] sm:text-xs font-light leading-relaxed line-clamp-2 text-zinc-500">{truncateWords(product.description, 18)}</p>
                    </div>
                    <div className="flex items-center justify-center gap-3 sm:justify-between pt-4 mt-4 border-t border-zinc-100">
                      <span className="text-lg font-black text-zinc-950">{money(product.price)}</span>
                      {product.available ? (
                        <AddToCartButton quiet type="submit" lines={lines} className={BUY}>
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
            <div
              className="mt-12 flex justify-center [&_a]:font-black [&_a]:text-sm sm:[&_a]:text-xs [&_a]:uppercase [&_a]:tracking-widest [&_a]:inline-flex [&_a]:items-center [&_a]:px-2 [&_a]:py-2 [&_span]:text-sm sm:[&_span]:text-xs"
              dangerouslySetInnerHTML={{ __html: defaultPaginationHtml(pg, ctx?.path ?? "") }}
            />
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-j1-cards>
            {demo.names.map((name, i) => (
              <div key={name} className={CARD} data-j1-card data-j1-type={demo.types[i]}>
                <div className="w-full aspect-square sm:aspect-auto sm:h-72 rounded-2xl border relative overflow-hidden flex items-center justify-center transition-colors bg-zinc-50 border-zinc-100">
                  <span className={BADGE}>{demo.badges[i]}</span>
                  <button type="button" aria-label="Add to wishlist" className="absolute top-3 right-3 z-10 p-2.5 rounded-full border transition-all bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700 cursor-pointer"><HeartIcon /></button>
                  <DeviceMock color={demo.colors[i]} variant={variant} className=" transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-[5deg]" />
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-center justify-center gap-3">
                    <a href={allUrl} aria-label="View product" className="p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><EyeIcon /></a>
                    <a href={allUrl} aria-label="Add to cart" className="p-3 rounded-full bg-white text-black hover:bg-brand hover:text-white transition-colors shadow-lg cursor-pointer"><CartIcon /></a>
                  </div>
                  <div className="flex sm:hidden absolute bottom-3 right-3 z-10 gap-2">
                    <a href={allUrl} aria-label="View product" className="p-2.5 rounded-full bg-white/95 text-zinc-900 border border-zinc-200 shadow-md cursor-pointer"><EyeIcon /></a>
                    <a href={allUrl} aria-label="Add to cart" className="p-2.5 rounded-full bg-zinc-950 text-white shadow-md cursor-pointer"><CartIcon /></a>
                  </div>
                </div>
                <div className={`mt-5 space-y-2 ${variant === "juul1" ? "text-left" : "text-center sm:text-left"}`}>
                  <div className={variant === "juul1" ? "flex items-center justify-between" : "flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-between"}>
                    <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">{demo.catLabels[i]}</span>
                  </div>
                  <h3 className="text-base font-bold leading-snug min-h-[2.75rem] line-clamp-2 transition-colors text-zinc-900 hover:text-success cursor-pointer">{name}</h3>
                  <p className="text-[11px] sm:text-xs font-light leading-relaxed line-clamp-2 text-zinc-500">{demo.descs[i]}</p>
                </div>
                <div className={variant === "juul1" ? "flex items-center justify-between pt-4 mt-4 border-t border-zinc-100" : "flex items-center justify-center gap-3 sm:justify-between pt-4 mt-4 border-t border-zinc-100"}>
                  <span className="text-lg font-black text-zinc-950">{demo.prices[i]}</span>
                  <a href={allUrl} className={BUY}>
                    <CartIcon className="w-3.5 h-3.5" />
                    {str(s, "buy_label")}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Juul1CollectionGrid(props: SectionProps) {
  return <CollectionGrid {...props} variant="juul1" />;
}
export function Juul2CollectionGrid(props: SectionProps) {
  return <CollectionGrid {...props} variant="juul2" />;
}

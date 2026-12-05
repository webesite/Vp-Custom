import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { getProductsByHandles } from "@/lib/data/products";
import { productRefHandles, type GalleryImage } from "@/lib/data/product";
import { metafieldTag } from "@/lib/data/metafields";
import { stripHtml, truncateWordsLiquid } from "@/lib/liquid";
import { ShopImage } from "@/components/ui/ShopImage";
import { CardRating } from "@/components/product/CardRating";
import { CartIcon } from "@/components/product/CardIcons";
import { getSiteSettings } from "@/lib/data/site-config";
import { ProductMainControl } from "./ProductMainControl";

const CHEVRON = <svg className="w-3.5 h-3.5 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;
const TITLE_TAGS = ["h1", "h2", "h3", "h4", "p"] as const;

/** `image | image_url: width: W | image_tag` width/height attributes. */
function dims(img: GalleryImage, w: number) {
  const width = Math.min(w, img.width || w);
  return { imgWidth: width, imgHeight: img.width ? Math.round((width * img.height) / img.width) : undefined };
}

/** sections/juul1-product-main.liquid */
export default async function ProductMain({ section, ctx }: SectionProps) {
  const product = ctx?.product;
  if (!product) return null;
  const s = section.settings;
  const [fmt, siteSettings] = await Promise.all([getMoneyFormats(), getSiteSettings()]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const variant = product.variant;
  const price = variant?.price ?? product.price;
  const themeBullets = str(s, "shipping_bullets").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  const adminBullets = [
    siteSettings.productPage?.shippingText?.trim(),
    siteSettings.productPage?.returnText?.trim(),
  ].filter((x): x is string => Boolean(x));
  const bullets = adminBullets.length ? adminBullets : themeBullets;
  const collectionUrl = product.firstCollection?.url ?? "/collections/all";
  const images = product.gallery.slice(0, 6);
  const TitleTag = (TITLE_TAGS as readonly string[]).includes(str(s, "product_title_heading_tag")) ? (str(s, "product_title_heading_tag") as (typeof TITLE_TAGS)[number]) : "h2";

  const vapeBadge = typeof product.metafields["vape.badge"] === "string" ? product.metafields["vape.badge"].trim() : "";
  const vapeSubtitle = typeof product.metafields["vape.subtitle"] === "string" ? product.metafields["vape.subtitle"].trim() : "";
  const vapeShort = typeof product.metafields["vape.short_description"] === "string" ? stripHtml(product.metafields["vape.short_description"]).trim() : "";

  // Short description priority: vape.short_description → custom.product_short_description → section setting → truncated description
  const mfShort = stripHtml(metafieldTag(product.metafields["custom.product_short_description"])).trim();
  const shortDesc = vapeShort || mfShort || (str(s, "short_description") ? stripHtml(str(s, "short_description")) : truncateWordsLiquid(stripHtml(product.descriptionHtml), 40));

  const keySpecKeys = Array.isArray(product.metafields["vape.key_spec_keys"]) ? (product.metafields["vape.key_spec_keys"] as unknown[]).map(String) : [];
  const customSpecs = Array.isArray(product.metafields["vape.custom_specs"]) ? (product.metafields["vape.custom_specs"] as { name?: string; value?: string; featured?: boolean }[]) : [];
  const keySpecPills: { label: string; value: string }[] = [
    ...keySpecKeys
      .map((k) => {
        const val = product.metafields[`vape.${k}`];
        return val != null && String(val).trim() ? { label: k.replace(/_/g, " "), value: String(val).trim() } : null;
      })
      .filter((x): x is { label: string; value: string } => Boolean(x)),
    ...customSpecs
      .filter((c) => c?.featured && c.name && c.value)
      .map((c) => ({ label: String(c.name), value: String(c.value) })),
  ];

  const addons = (await getProductsByHandles(productRefHandles(product.metafields["custom.addons"]))).slice(0, 3);
  const hasRating = Boolean(product.rating);
  const imgAlt = (i: GalleryImage) => i.alt || product.title;

  return (
    <section className="pt-32 pb-10 sm:pt-28 sm:pb-14 bg-zinc-50 text-zinc-900 text-left" style={{ ["--color-brand" as string]: "#10b981" }} data-j1-product data-variant-id={variant?.id ?? ""} data-price-cents={Math.round(price * 100)}>
      <ProductMainControl merchandiseId={variant?.id ?? ""} priceCents={Math.round(price * 100)} />
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
        <nav className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-3 sm:mb-4 select-none">
          <a href="/" className="transition-colors cursor-pointer text-zinc-400 hover:text-zinc-950">Home</a>
          {CHEVRON}
          <a href={collectionUrl} className="transition-colors cursor-pointer text-zinc-400 hover:text-zinc-950">
            {str(s, "breadcrumb_collection")}
          </a>
          {CHEVRON}
          <span className="capitalize text-zinc-500">{product.productType || "kits"}</span>
          {CHEVRON}
          <span className="truncate max-w-[150px] sm:max-w-xs text-zinc-800">{product.title}</span>
        </nav>

        <div className="rounded-3xl border border-zinc-200/80 bg-white shadow-md shadow-zinc-100 px-4 py-4 sm:p-6 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start relative">
            <div className="lg:col-span-6 w-full h-full">
              <div className="flex flex-col gap-5 w-full h-full">
                <div className="relative flex flex-col items-center justify-center border rounded-3xl p-6 overflow-hidden min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] h-full bg-white border-zinc-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
                  <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
                    <span></span>
                    <button type="button" data-j1-zoom aria-label="Zoom image" className="w-10 h-10 rounded-full flex items-center justify-center transition-colors ml-auto hover:bg-zinc-100 text-zinc-500 cursor-pointer">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.34-4.34" /><path d="M11 8v6" /><path d="M8 11h6" /></svg>
                    </button>
                  </div>
                  <div className="w-full flex-1 flex items-center justify-center mt-4 sm:mt-0 relative min-h-[350px] lg:min-h-[450px]">
                    {images.length ? (
                      images.map((img, i) => (
                        <div key={img.url} data-j1-slide={i} className="absolute inset-0 flex items-center justify-center" hidden={i > 0}>
                          <ShopImage src={img.url} width={1200} {...dims(img, 1200)} alt={imgAlt(img)} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} className="object-contain max-h-full max-w-full drop-shadow-2xl" sizes="(max-width: 768px) 100vw, 50vw" />
                        </div>
                      ))
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src="/assets/deal-bundle.png" alt={product.title} className="object-contain max-h-full max-w-full drop-shadow-2xl" width={800} height={800} />
                    )}
                  </div>
                </div>

                {images.length > 1 && (
                  <div className="flex gap-3 justify-center flex-wrap">
                    {images.map((img, i) => (
                      <button key={img.url} type="button" data-j1-thumb={i} className={`j1-thumb relative w-16 h-16 rounded-xl border overflow-hidden p-1 transition-all cursor-pointer ${i === 0 ? "is-active" : "border-zinc-200 bg-white opacity-70"}`}>
                        <ShopImage src={img.url} width={128} {...dims(img, 128)} alt={imgAlt(img)} className="object-contain w-full h-full" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-success">
                  <svg className="w-3.5 h-3.5 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /></svg>
                  <span className="text-[9px] font-black uppercase tracking-widest">{vapeBadge || product.tags[0] || str(s, "default_badge")}</span>
                </div>
                <TitleTag className="text-xl sm:text-2xl font-extrabold leading-tight tracking-tight text-zinc-950">{product.title}</TitleTag>
                {vapeSubtitle && <p className="text-xs font-semibold text-zinc-500">{vapeSubtitle}</p>}

                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  {hasRating && (
                    <>
                      <CardRating rating={product.rating} />
                      <span className="text-zinc-400 text-[9px]">|</span>
                    </>
                  )}
                  {product.available ? (
                    <span className="text-success font-bold uppercase tracking-wider text-[9px]">In Stock</span>
                  ) : (
                    <span className="text-brand font-bold uppercase tracking-wider text-[9px]">Sold Out</span>
                  )}
                </div>

                <p className="text-[11px] sm:text-xs font-light leading-snug max-w-2xl pt-0.5 text-zinc-700" dangerouslySetInnerHTML={{ __html: shortDesc }} />

                <div>
                  <span className="text-[11px] font-semibold text-zinc-900">{str(s, "brand_line")}</span>
                </div>

                {keySpecPills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {keySpecPills.map((ks) => (
                      <span key={ks.label} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700">
                        <span className="uppercase tracking-wider text-zinc-400 text-[9px]">{ks.label}:</span>
                        <span className="font-bold text-zinc-900">{ks.value}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="h-[1px] w-full bg-gradient-to-r from-brand via-brand/20 to-transparent mt-3 mb-2"></div>

                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Price:</span>
                  <span className="text-xl sm:text-2xl font-black text-zinc-950 tracking-tight leading-none">{money(price)}</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl border bg-zinc-100/50 border-zinc-200">
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs text-left">
                  {bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5 leading-snug text-zinc-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand mt-1.5 flex-shrink-0"></span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {addons.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-zinc-100">
                  <h4 className="w-full text-xs sm:text-[13px] uppercase font-bold tracking-widest py-2.5 px-3 rounded-lg border flex items-center justify-center gap-2.5 bg-gradient-to-r from-brand/10 to-brand/10 text-brand border-brand/20 shadow-sm shadow-brand/10">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                    <span>{str(s, "addons_heading")} <span className="opacity-75 font-semibold">({str(s, "addons_subheading")})</span></span>
                  </h4>
                  <div className="flex flex-col gap-1 p-2 rounded-2xl border bg-zinc-50/70 border-zinc-200">
                    {addons.map((a) => (
                      <label key={a.id} className="j1-addon flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all duration-300 select-none border border-transparent hover:bg-white/50">
                        <input type="checkbox" className="sr-only" data-j1-addon data-addon-variant={a.variant?.id ?? ""} data-addon-price={Math.round((a.variant?.price ?? a.price) * 100)} />
                        <span className="j1-addon-check w-4 h-4 rounded flex items-center justify-center border transition-all flex-shrink-0 border-zinc-300 bg-white text-white">
                          <svg className="w-3 h-3 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                        </span>
                        <span className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 border bg-white border-zinc-200">
                          {a.image ? (
                            <ShopImage src={a.image.url} width={56} imgWidth={Math.min(56, a.image.width)} imgHeight={Math.round((Math.min(56, a.image.width) * a.image.height) / a.image.width)} alt={a.image.alt || a.title} className="object-contain w-7 h-7" />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src="/assets/deal-bundle.png" alt={a.title} className="object-contain w-7 h-7" width={28} height={28} />
                          )}
                        </span>
                        <span className="flex-1 min-w-0 flex items-center justify-between gap-3">
                          <span className="text-[11px] font-bold truncate text-zinc-800" title={a.title}>{a.title}</span>
                          <span className="text-[10px] font-black text-brand flex-shrink-0">+{money(a.variant?.price ?? a.price)}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between py-1 mb-2 mt-2">
                <div className="flex items-center border rounded-full px-2 justify-between w-[90px] sm:w-28 h-10 flex-shrink-0 bg-white border-zinc-200 text-zinc-800">
                  <button type="button" data-j1-qty-minus className="w-9 h-9 rounded-full transition-colors font-bold text-lg cursor-pointer flex items-center justify-center hover:bg-zinc-100">-</button>
                  <span className="text-[11px] sm:text-xs font-bold" data-j1-qty>1</span>
                  <button type="button" data-j1-qty-plus className="w-9 h-9 rounded-full transition-colors font-bold text-lg cursor-pointer flex items-center justify-center hover:bg-zinc-100">+</button>
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Total: <span className="text-zinc-950 font-black text-xl ml-1.5" data-j1-total>{formatMoney(price, "{{amount}}")}</span>
                </span>
              </div>

              <div className="flex flex-row items-center gap-2 w-full">
                {product.available ? (
                  <>
                    <button type="button" data-j1-add className="flex-1 h-12 font-bold uppercase tracking-widest text-[10px] sm:text-xs rounded-full flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] cursor-pointer bg-zinc-950 hover:bg-brand text-white shadow-md">
                      <CartIcon />
                      {str(s, "add_label")}
                    </button>
                    <button type="button" data-j1-buy className="flex-1 h-12 font-bold uppercase tracking-widest text-[10px] sm:text-xs rounded-full flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] cursor-pointer bg-zinc-800 hover:bg-brand text-white border border-zinc-700">
                      {str(s, "buy_now_label")}
                    </button>
                  </>
                ) : (
                  <span className="flex-1 h-12 font-bold uppercase tracking-widest text-[10px] sm:text-xs rounded-full flex items-center justify-center gap-2 bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed">Sold out</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div data-j1-lightbox className="fixed inset-0 z-[100] flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-8 select-none hidden">
        <button type="button" data-j1-lightbox-close aria-label="Close" className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        <div className="relative max-w-2xl max-h-[70vh] w-full h-full flex items-center justify-center p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-j1-lightbox-img alt={product.title} width={1000} height={1000} className="object-contain max-h-full max-w-full" />
        </div>
        <div className="text-center mt-6">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">{product.title}</h4>
        </div>
      </div>

      {product.available && (
        <div data-j1-sticky className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] bg-white/95 border-zinc-200/80 backdrop-blur-md text-zinc-900 translate-y-full transition-transform duration-300">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 flex-shrink-0 bg-zinc-100 rounded-xl overflow-hidden p-1 border border-zinc-200">
              {product.image ? (
                <ShopImage src={product.image.url} width={80} imgWidth={Math.min(80, product.image.width)} imgHeight={Math.round((Math.min(80, product.image.width) * product.image.height) / product.image.width)} alt="" className="w-full h-full object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/assets/deal-bundle.png" alt={product.title} className="w-full h-full object-contain" width={40} height={40} />
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-black truncate max-w-[120px] sm:max-w-[200px]">{product.title}</h4>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-zinc-900" data-j1-sticky-total>{money(price)}</span>
                <span className="text-[10px] text-zinc-500 line-through" data-j1-sticky-original></span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" data-j1-add aria-label="Add to cart" className="p-3 rounded-full border flex items-center justify-center transition-colors cursor-pointer bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-zinc-900">
              <CartIcon />
            </button>
            <button type="button" data-j1-buy className="px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shadow-md bg-zinc-950 hover:bg-success text-white shadow-zinc-950/20">
              &#9889; Buy Now
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

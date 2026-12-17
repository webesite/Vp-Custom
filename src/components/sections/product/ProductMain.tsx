import { env } from "@/core/config/env";
import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { getProduct } from "@/lib/data/product";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { productRefHandles } from "@/lib/data/product";
import { metafieldTag } from "@/lib/data/metafields";
import { stripHtml, truncateWordsLiquid } from "@/lib/liquid";
import { getFlavorsForStore, getSiteSettings } from "@/lib/data/site-config";
import { getWhatsappNumber } from "@/lib/data/contact";
import { sql } from "@/lib/db";
import { imageUrl } from "@/lib/theme/settings";
import { ProductBuyBox } from "./ProductBuyBox";
import { cardNeedsChoice } from "@/components/product/ProductCard";
import { matchingAddonHandles } from "@/lib/data/matching-addons";



const vendorHandleFor = (vendor: string) => (vendor ? vendor.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "");

/** sections/juul1-product-main.liquid */
export default async function ProductMain({ section, ctx }: SectionProps) {
  const product = ctx?.product;
  if (!product) return null;
  const s = section.settings;
  const [fmt, siteSettings] = await Promise.all([getMoneyFormats(), getSiteSettings()]);
  const variant = product.variant;
  const themeBullets = str(s, "shipping_bullets").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  const adminBullets = [
    siteSettings.productPage?.shippingText?.trim(),
    siteSettings.productPage?.returnText?.trim(),
  ].filter((x): x is string => Boolean(x));
  const bullets = adminBullets.length ? adminBullets : themeBullets;
  const collectionUrl = product.firstCollection?.url ?? "/collections/all";

  const vapeBadge = typeof product.metafields["vape.badge"] === "string" ? product.metafields["vape.badge"].trim() : "";
  const vapeSubtitle = typeof product.metafields["vape.subtitle"] === "string" ? product.metafields["vape.subtitle"].trim() : "";
  const vapeShort = typeof product.metafields["vape.short_description"] === "string" ? stripHtml(product.metafields["vape.short_description"]).trim() : "";

  // Short description priority: vape.short_description → custom.product_short_description → section setting → truncated description
  const mfShort = stripHtml(metafieldTag(product.metafields["custom.product_short_description"])).trim();
  const shortDesc = vapeShort || mfShort || (str(s, "short_description") ? stripHtml(str(s, "short_description")) : truncateWordsLiquid(stripHtml(product.descriptionHtml), 40));

  const keySpecKeys = Array.isArray(product.metafields["vape.key_spec_keys"]) ? (product.metafields["vape.key_spec_keys"] as unknown[]).map(String) : [];
  const customSpecs = Array.isArray(product.metafields["vape.custom_specs"]) ? (product.metafields["vape.custom_specs"] as { name?: string; value?: string; featured?: boolean; icon?: string }[]) : [];
  const keySpecPills: { label: string; value: string; icon?: string }[] = [
    ...keySpecKeys
      .map((k) => {
        const val = product.metafields[`vape.${k}`];
        const label = k.replace(/_/g, " ");
        return val != null && String(val).trim() ? { label: label.charAt(0).toUpperCase() + label.slice(1), value: String(val).trim() } : null;
      })
      .filter((x): x is { label: string; value: string } => Boolean(x)),
    ...customSpecs
      .filter((c) => c?.featured && c.name && c.value)
      .map((c) => ({ label: String(c.name), value: String(c.value), icon: c.icon })),
  ];

  // add-ons picked in the admin, else pods / coils that match this device by name
  const pickedAddons = productRefHandles(product.metafields["custom.addons"]);
  const addonHandles = pickedAddons.length ? pickedAddons : await matchingAddonHandles(product.title, product.vendor, product.handle);
  const addons = (await getProductsByHandles(addonHandles)).slice(0, 4);
  const specCards: never[] = [];
  // "Frequently bought together": matching pods / coils, else other kits from the same brand, else the same collection
  let together: CardProduct[] = addons.filter((a) => a.available).slice(0, 2);
  if (together.length < 2) {
    const pool = vendorHandleFor(product.vendor)
      ? (await getCollectionProducts(vendorHandleFor(product.vendor), 12).catch(() => ({ products: [] as CardProduct[] }))).products
      : [];
    const more = pool.length > 1 ? pool : product.firstCollection ? (await getCollectionProducts(product.firstCollection.handle, 12)).products : [];
    together = [...together, ...more.filter((x) => x.id !== product.id && x.available && !together.some((t) => t.id === x.id))].slice(0, 2);
  }
  // full data for the quick view popup of each "bought together" item
  const quickData = await Promise.all(
    together.map(async (t) => {
      const full = await getProduct(t.handle).catch(() => null);
      if (!full) return null;
      const qShort = typeof full.metafields["vape.short_description"] === "string" ? stripHtml(full.metafields["vape.short_description"]).trim() : "";
      const text = stripHtml(full.descriptionHtml).replace(/\s+/g, " ").trim();
      const cut = text.split(/\s*(?:Battery|Max(?:imum)? output|Coil resistance|Pod capacity|Charging|Vaping style)\s*:/i)[0].trim();
      const introText = qShort || (cut.length > 40 ? cut : text);
      return {
        handle: full.handle,
        url: full.url,
        title: full.title,
        vendor: full.vendor,
        intro: introText.slice(0, 220),
        images: full.gallery.slice(0, 5).map((g) => imageUrl(g.url, 800)),
        optionName: full.options.map((o) => o.name).join(" / ") || "Option",
        variants: full.variants.map((v) => ({ id: v.id, title: v.title, price: v.price, compareAtPrice: v.compareAtPrice, available: v.available })),
      };
    }),
  );
  // short intro: the description up to its spec lines ("… Battery: 1800mAh Max output: …")
  const descText = stripHtml(product.descriptionHtml).replace(/\s+/g, " ").trim();
  const introRaw = descText.split(/\s*(?:Battery|Max(?:imum)? output|Coil resistance|Pod capacity|Charging|Vaping style)\s*:/i)[0].trim();
  const intro = (vapeShort || (introRaw.length > 40 ? introRaw : stripHtml(shortDesc))).slice(0, 320);
  const hasRating = Boolean(product.rating);
  const pp = siteSettings.productPage ?? {};
  // flavours picked for this product in the admin product editor (ids of admin → Flavours entries)
  const flavourIds = Array.isArray(product.metafields["vape.flavors"]) ? (product.metafields["vape.flavors"] as unknown[]).map(String) : [];
  const flavours = flavourIds.length
    ? (await getFlavorsForStore()).filter((f) => flavourIds.includes(f.id) || flavourIds.includes(f.id.split("/").pop() || ""))
    : [];
  const strengths = Array.isArray(product.metafields["vape.nicotine_options"])
    ? (product.metafields["vape.nicotine_options"] as unknown[]).map((x) => String(x).trim()).filter(Boolean)
    : [];
  const whatsapp = pp.showWhatsapp === false ? "" : await getWhatsappNumber(pp.whatsappNumber);
  const badges = (pp.trustBadges ?? []).filter((b) => b?.title?.trim());
  const lowStockRaw = String(pp.lowStockAt ?? "").trim();
  const vendorSlug = product.vendor ? product.vendor.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "";
  const vendorHandle = vendorSlug
    ? (await sql<{ handle: string }>("SELECT handle FROM collections WHERE handle = $1 AND published", [vendorSlug]).catch(() => []))[0]?.handle ?? ""
    : "";

  return (
    <section className="vp-pd" data-section="product-main">
      <div className="vp-pd__inner">
        <ProductBuyBox
          handle={product.handle}
          crumbs={[{ label: "Home", url: "/" }, { label: str(s, "breadcrumb_collection") || "Shop", url: collectionUrl }]}
          intro={intro}
          togetherTitle={pp.togetherTitle?.trim() || "Frequently bought together"}
          together={pp.showTogether === false ? [] : together.map((t, i) => ({ handle: t.handle, url: t.url, title: t.title, price: t.price, image: t.image ? imageUrl(t.image.url, 160) : null, // quick add only when there is nothing to choose (one variant, no flavours); otherwise the customer picks first
            variantId: t.variant?.available && t.variantCount === 1 && !cardNeedsChoice(t) ? t.variant.id : null,
            // flavours are picked on the product page only, so no quick view for those
            quick: cardNeedsChoice(t) ? null : quickData[i] }))}
          title={product.title}
          vendor={product.vendor}
          vendorUrl={vendorHandle ? `/collections/${vendorHandle}` : null}
          badge={vapeBadge || str(s, "default_badge")}
          subtitle={vapeSubtitle}
          shortDesc={stripHtml(shortDesc).trim()}
          rating={hasRating ? product.rating : null}
          gallery={product.gallery.map((g) => ({ ...g, alt: g.alt || product.title }))}
          options={product.options.map((o) => ({ ...o, hidden: pp.showColour === false && /^colou?rs?$/i.test(o.name.trim()) }))}
          variants={product.variants}
          initialVariantId={variant?.id ?? null}
          specs={keySpecPills}
          specCards={specCards}
          addons={[]}
          addonsHeading={str(s, "addons_heading")}
          flavours={flavours.map((f) => ({ name: f.name, color: f.color, image: f.image, inStock: f.inStock }))}
          strengths={strengths}
          badges={badges.length ? badges : bullets.map((b) => ({ icon: b, title: b, sub: "" }))}
          moneyFormat={fmt.money}
          labels={{
            add: pp.addLabel?.trim() || str(s, "add_label") || "Add to cart",
            buy: pp.buyLabel?.trim() || str(s, "buy_now_label") || "Buy now",
            soldOut: "Sold out",
            deliveryNote: pp.deliveryNote?.trim() ?? "",
            vatNote: siteSettings.checkout?.vatNote?.trim() ?? "",
          }}
          lowStockAt={lowStockRaw === "" ? 5 : Math.max(0, parseInt(lowStockRaw, 10) || 0)}
          whatsapp={whatsapp}
          pageUrl={`${env.SITE_URL.replace(/\/$/, "")}/products/${product.handle}`}
        />
      </div>
    </section>
  );
}

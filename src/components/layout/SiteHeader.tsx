import { getGroupSection, getThemeSettings } from "@/lib/theme/store";
import { getMenu } from "@/lib/data/menu";
import { getShop } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { getBusinessFacts } from "@/lib/data/about";
import { getBrandLogos } from "@/lib/data/brand-logos";
import { getT } from "@/lib/theme/i18n";
import { imageUrl, linkUrl, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { specIconSvg } from "@/lib/spec-icons";
import { HeaderNav, type MegaCategory } from "./HeaderNav";

/** Category tiles in the mega menu (existing collections), with a short line under each. */
const MEGA_CATEGORIES: { handle: string; sub: string; icon: string }[] = [
  { handle: "refillable-pod-kits", sub: "Easy to use, refillable systems", icon: "pod" },
  { handle: "pre-filled-pod-kits", sub: "Convenient, pre-filled pods", icon: "flavour" },
  { handle: "replacement-pods-coils", sub: "Pods, coils and cartridges", icon: "coil" },
  { handle: "disposable-pods", sub: "Ready to vape, no refills", icon: "puffs" },
];

const handleOf = (url: string) => url.match(/^\/collections\/([^/?#]+)/)?.[1] ?? "";

/** sections/header-group.json → sections/header.liquid */
export async function SiteHeader() {
  const section = await getGroupSection("header-group", "header");
  if (!section) return null;
  const s = section.settings;
  const [settings, menu, shop, t, siteSettings, facts, logos] = await Promise.all([
    getThemeSettings(),
    getMenu(str(s, "menu")),
    getShop(),
    getT(),
    getSiteSettings(),
    getBusinessFacts().catch(() => null),
    getBrandLogos().catch(() => ({}) as Record<string, string>),
  ]);
  const adminCats = (siteSettings.theme?.megaCategories ?? []).filter((c) => c.handle?.trim());
  const catDefs = adminCats.length
    ? adminCats.map((c, idx) => ({
        handle: c.handle.trim(),
        titleOverride: c.title?.trim() || "",
        sub: c.subtitle?.trim() || "",
        icon: MEGA_CATEGORIES[idx % MEGA_CATEGORIES.length].icon,
      }))
    : MEGA_CATEGORIES.map((c) => ({ ...c, titleOverride: "" }));
  const mb = siteSettings.theme?.megaBanner;
  const megaCardUrl = mb?.href?.trim() || linkUrl(str(s, "mega_card_url"), "/collections/best-sellers");
  const [cats, card] = await Promise.all([
    Promise.all(catDefs.map((c) => getCollectionProducts(c.handle, 1).catch(() => ({ collection: null, products: [] })))),
    getCollectionProducts(handleOf(megaCardUrl) || "best-sellers", 2).catch(() => ({ collection: null, products: [] })),
  ]);
  const megaCategories: MegaCategory[] = cats.flatMap((r, i) =>
    r.collection
      ? [
          {
            title: catDefs[i].titleOverride || r.collection.title,
            url: r.collection.url,
            sub: catDefs[i].sub,
            icon: specIconSvg(catDefs[i].icon, catDefs[i].titleOverride || r.collection.title),
            image: r.collection.image?.url ?? r.products[0]?.image?.url ?? "",
          },
        ]
      : [],
  );
  const brandLogo = (url: string) => {
    const ref = logos[handleOf(url)];
    return ref ? imageUrl(ref, 160) : "";
  };
  const logo = siteSettings.logoUrl
    ? {
        src: siteSettings.logoUrl,
        srcSet: siteSettings.logoUrl,
        width: settings.logo_width || 140,
        widthMobile: settings.logo_width_mobile || 110,
      }
    : settings.logo
      ? {
          src: imageUrl(settings.logo, 600),
          srcSet: `${imageUrl(settings.logo, 300)} 300w, ${imageUrl(settings.logo, 600)} 600w, ${imageUrl(settings.logo, 900)} 900w`,
          width: settings.logo_width,
          widthMobile: settings.logo_width_mobile,
        }
      : null;
  return (
    <div id={`shopify-section-${section.id}`} className="shopify-section shopify-section-group-header-group">
      <HeaderNav
        sectionId={section.id}
        shopName={shop.name}
        logo={logo}
        wordmark={[str(s, "wordmark_part_1"), str(s, "wordmark_part_2"), str(s, "wordmark_part_3")]}
        menu={menu.map((l) => ({ title: l.title, url: l.url, items: l.items.map((c) => ({ title: c.title, url: c.url, logo: brandLogo(c.url) })) }))}
        megaCategories={megaCategories}
        mega={{
          heading: str(s, "mega_heading") || "Popular brands",
          label: mb?.badge?.trim() || str(s, "mega_card_label") || "Top pick",
          title: mb?.title?.trim() || str(s, "mega_card_title") || "Top Pod Kits in the UAE",
          subtitle: mb?.subtitle?.trim() || "",
          button: str(s, "mega_card_button") || "Shop Best Sellers",
          url: megaCardUrl,
          images: card.products.map((x) => x.image?.url ?? "").filter(Boolean),
        }}
        ctaLabel={str(s, "cta_label")}
        ctaUrl={linkUrl(str(s, "cta_url"), "/collections/all")}
        wishlistLabel={t("general.wishlist.title")}
        whatsapp={facts?.whatsapp}
        phone={facts?.phone}
        hours={facts?.hours}
        usp={
          s?.show_usp === false
            ? []
            : [1, 2, 3].map((n) => ({
                icon: str(s, `usp_${n}_icon`) || ["truck", "cash", "clock"][n - 1],
                title: str(s, `usp_${n}_title`),
                text: str(s, `usp_${n}_text`),
              }))
        }
      />
    </div>
  );
}

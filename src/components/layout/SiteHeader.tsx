import { getGroupSection, getThemeSettings } from "@/lib/theme/store";
import { getMenu } from "@/lib/data/menu";
import { getShop } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { getT } from "@/lib/theme/i18n";
import { imageUrl, linkUrl, str } from "@/lib/theme/settings";
import { HeaderNav } from "./HeaderNav";

/** sections/header-group.json → sections/header.liquid */
export async function SiteHeader() {
  const section = await getGroupSection("header-group", "header");
  if (!section) return null;
  const s = section.settings;
  const [settings, menu, shop, t, siteSettings] = await Promise.all([
    getThemeSettings(),
    getMenu(str(s, "menu")),
    getShop(),
    getT(),
    getSiteSettings(),
  ]);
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
        menu={menu.map((l) => ({ title: l.title, url: l.url }))}
        ctaLabel={str(s, "cta_label")}
        ctaUrl={linkUrl(str(s, "cta_url"), "/collections/all")}
        wishlistLabel={t("general.wishlist.title")}
      />
    </div>
  );
}

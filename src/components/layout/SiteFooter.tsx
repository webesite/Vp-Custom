import Link from "next/link";
import { getGroupSection, getThemeSettings } from "@/lib/theme/store";
import { getMenu } from "@/lib/data/menu";
import { getShop } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { getT } from "@/lib/theme/i18n";
import { imageUrl, linkUrl, str } from "@/lib/theme/settings";
import { InlineParagraphs } from "@/components/ui/RichText";
import { CopyButton, ScrollTopButton, NewsletterForm } from "./FooterClient";

const linkCls = "transition-colors cursor-pointer text-left block w-full hover:text-brand text-zinc-500";
const colLinkCls = "transition-colors cursor-pointer block w-full text-left hover:text-brand text-zinc-500";

/** sections/footer-group.json → sections/footer.liquid */
export async function SiteFooter() {
  const section = await getGroupSection("footer-group", "footer");
  if (!section) return null;
  const s = section.settings;
  const [settings, quick, cols, shop, t, siteSettings] = await Promise.all([
    getThemeSettings(),
    getMenu(str(s, "quick_links_menu")),
    getMenu(str(s, "collections_menu")),
    getShop(),
    getT(),
    getSiteSettings(),
  ]);
  const year = new Date().getFullYear();
  const basePhones = [str(s, "phone_1"), str(s, "phone_2")].filter(Boolean);
  const phones = siteSettings.phone
    ? [siteSettings.phone, ...basePhones.filter((p) => p !== siteSettings.phone)]
    : basePhones;
  const footerLinksOverride = siteSettings.theme?.footerLinks?.[0]?.links?.filter((l) => l.label && l.url);
  const quickLinks = footerLinksOverride?.length
    ? footerLinksOverride.map((l) => ({ title: l.label, url: l.url }))
    : quick;
  const footerBlurb = siteSettings.footerText || str(s, "brand_blurb");
  const newsletterPh = siteSettings.theme?.newsletterText || str(s, "newsletter_placeholder");
  const socials = [
    { key: "facebook_url", label: "Facebook", hover: "hover:border-[#1877F2]/40", icon: "text-[#1877F2]", path: <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /> },
    { key: "instagram_url", label: "Instagram", hover: "hover:border-[#DD2A7B]/40", icon: "text-[#DD2A7B]", path: <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /> },
    { key: "whatsapp_url", label: "WhatsApp", hover: "hover:border-[#1DA851]/40", icon: "text-[#1DA851]", path: <><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.864.002-2.637-1.019-5.114-2.875-6.973-1.857-1.859-4.335-2.88-6.97-2.882-5.437 0-9.863 4.42-9.867 9.864-.001 1.765.487 3.487 1.41 4.98L1.724 22.22l6.23-1.635c.197.108.397.214.603.307z" /><path d="M17.472 14.382c-.301-.15-1.781-.879-2.056-.979-.275-.1-.475-.15-.675.15-.2.3-.775.979-.95 1.179-.175.2-.35.225-.651.075-.301-.15-1.27-.467-2.42-1.493-.895-.798-1.5-1.783-1.675-2.083-.175-.3-.019-.462.13-.61.135-.133.301-.352.451-.527.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.526-.075-.15-.675-1.625-.925-2.225-.244-.588-.492-.51-.675-.519-.175-.008-.375-.01-.575-.01-.2 0-.525.075-.8 1.05-.275 1.05-.85 2.575-.85 2.675 0 .1.05.2.2.35.15.15 1.34 2.046 3.25 2.875.455.197.81.314 1.087.402.458.147.876.126 1.205.077.367-.054 1.781-.729 2.03-1.432.25-.703.25-1.305.175-1.433-.075-.125-.275-.2-.575-.35z" /></> },
    { key: "tiktok_url", label: "TikTok", hover: "hover:border-zinc-400/60", icon: "text-zinc-900", path: <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" /> },
  ];

  return (
    <div id={`shopify-section-${section.id}`} className="shopify-section shopify-section-group-footer-group">
      <footer id="contact-section" className="transition-colors duration-500 text-zinc-500 text-xs border-t py-12 relative overflow-hidden bg-zinc-50 border-zinc-200" data-footer-id={section.id}>
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-8 relative z-10">
          <div className="lg:col-span-3 space-y-4 text-left lg:border-r border-zinc-200/60 lg:pr-6">
            <Link href="/" className="cursor-pointer flex items-center gap-1 group w-fit select-none" aria-label={shop.name}>
              {siteSettings.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={siteSettings.logoUrl}
                  alt={shop.name}
                  loading="lazy"
                  className="h-auto w-auto object-contain"
                  style={{ maxWidth: `${settings.logo_width || 140}px` }}
                />
              ) : settings.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl(settings.logo, 600)}
                  srcSet={`${imageUrl(settings.logo, 300)} 300w, ${imageUrl(settings.logo, 600)} 600w`}
                  sizes={`${settings.logo_width}px`}
                  alt={shop.name}
                  loading="lazy"
                  className="h-auto w-auto object-contain"
                  style={{ maxWidth: `${settings.logo_width}px` }}
                />
              ) : (
                <>
                  <span className="text-base font-black tracking-wider transition-colors font-outfit">
                    <span className="text-zinc-950 group-hover:text-brand">VAPE</span>{" "}
                    <span className="relative text-brand group-hover:text-brand/80">PODS</span>
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full animate-ping bg-brand ml-3.5"></span>
                </>
              )}
            </Link>

            <InlineParagraphs className="leading-relaxed font-medium" html={footerBlurb} />

            <div className="grid grid-cols-2 gap-3 pt-2">
              {socials.filter((so) => str(s, so.key).trim()).map((so) => (
                <a
                  key={so.key}
                  href={str(s, so.key)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-2xl border bg-white border-zinc-200 shadow-sm transition-all duration-300 hover:shadow-md ${so.hover} hover:-translate-y-0.5 no-underline`}
                  aria-label={so.label}
                >
                  <svg className={`w-4.5 h-4.5 fill-current ${so.icon} shrink-0`} viewBox="0 0 24 24">{so.path}</svg>
                  <span className="text-xs font-bold text-zinc-800">{so.label}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-left lg:border-r border-zinc-200/60 lg:pr-6 lg:pl-2">
            <h4 className="text-xs uppercase font-black tracking-widest text-zinc-800">{str(s, "quick_links_heading")}</h4>
            <ul className="space-y-2 text-xs font-semibold">
              {(quickLinks.length
                ? quickLinks
                : [
                    { title: "Home", url: "/" },
                    { title: "Shop", url: "/collections/all" },
                    { title: "About Us", url: "#features" },
                    { title: "Privacy", url: linkUrl(str(s, "privacy_url"), "/") },
                    { title: "Terms", url: linkUrl(str(s, "terms_url"), "/") },
                    { title: "HTML Sitemap", url: "/pages/sitemap" },
                  ]
              ).map((l, i) => (
                <li key={i}>
                  <Link href={l.url} className={linkCls}>{l.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3 text-left lg:border-r border-zinc-200/60 lg:pr-6 lg:pl-2">
            <h4 className="text-xs uppercase font-black tracking-widest text-zinc-800">{str(s, "collections_heading")}</h4>
            <ul className="space-y-2 text-xs font-semibold">
              {(cols.length
                ? cols
                : [
                    { title: "Pod Kits", url: "/collections/pod-kits" },
                    { title: "New Arrivals", url: "/collections/new-arrivals" },
                    { title: "Deals", url: "/collections/deals" },
                    { title: "All Products", url: "/collections/all" },
                  ]
              ).map((l, i) => (
                <li key={i}>
                  <Link href={l.url} className={colLinkCls}>{l.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-left lg:border-r border-zinc-200/60 lg:pr-6 lg:pl-2">
            <h4 className="text-xs uppercase font-black tracking-widest text-zinc-800">{str(s, "contact_heading")}</h4>
            <p className="leading-relaxed font-semibold">{str(s, "address")}</p>
            <div className="space-y-3 pt-1">
              {phones.map((phone) => (
                <div key={phone} className="flex items-center justify-between gap-3 p-2.5 rounded-2xl border bg-white border-zinc-200 shadow-sm transition-all duration-300 hover:shadow-md">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-brand/10 text-brand">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </span>
                    <span className="text-xs font-bold text-zinc-800 truncate">{phone}</span>
                  </div>
                  <CopyButton value={phone} />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-left lg:pl-2">
            <h4 className="text-xs uppercase font-black tracking-widest text-zinc-800">{str(s, "map_heading")}</h4>
            <a
              href={str(s, "map_link_url", "https://maps.google.com/?q=Sheikh+Zayed+Road,+Downtown+Dubai")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-20 rounded-xl overflow-hidden border relative group block transition-all duration-300 border-zinc-200"
            >
              <iframe
                src={str(s, "map_embed_url")}
                width="100%"
                height="100%"
                style={{ border: 0, filter: "none" }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full opacity-80"
                title="Location"
              ></iframe>
            </a>
            <NewsletterForm sectionId={section.id} placeholder={newsletterPh} />
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 mt-10 pt-8 border-t space-y-6 relative z-10 border-zinc-200">
          <div className="py-6 border-y max-w-3xl mx-auto text-center space-y-2 border-success/20">
            <p className="font-black uppercase tracking-[0.25em] text-[10px] text-success">{str(s, "warning_label")}</p>
            <div className="footer-warning text-[11px] sm:text-xs font-semibold tracking-wide max-w-2xl mx-auto leading-relaxed text-zinc-700" dangerouslySetInnerHTML={{ __html: str(s, "warning_text") }} />
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center text-xs text-zinc-500 gap-1.5 sm:gap-3 pt-2 text-center">
            <p className="font-semibold">{t("footer.copyright", { year, name: str(s, "copyright_text") })}</p>
            <span className="hidden sm:inline text-zinc-300" aria-hidden="true">&bull;</span>
            <p className="flex items-center gap-1 font-semibold">
              {t("footer.made_with")}
              <svg className="w-3 h-3 text-success fill-success" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              &amp;{" "}
              <a href="https://webestone.com/" target="_blank" rel="noopener noreferrer" className="font-bold hover:text-success text-zinc-700">{str(s, "credit_text")}</a>
            </p>
          </div>
        </div>

        <ScrollTopButton label={t("footer.scroll_to_top")} />
      </footer>
    </div>
  );
}

import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "../globals.css";
import { getThemeSettings } from "@/lib/theme/store";
import { imageUrl } from "@/lib/theme/settings";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { NavProgress } from "@/components/layout/NavProgress";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCheckoutSettings, getMoneyFormats, getShop } from "@/lib/data/shop";
import { getSeoSettings, getSiteSettings, getTrackingConfig } from "@/lib/data/site-config";
import { env } from "@/core/config/env";
import { getT } from "@/lib/theme/i18n";
import { CartProvider } from "@/components/cart/CartContext";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { WishlistProvider } from "@/components/wishlist/WishlistContext";
import { PhotoZoom } from "@/components/ui/PhotoZoom";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import { StoreUiProvider } from "@/components/ui/StoreUi";
import { layoutCssVars, resolveStoreUi } from "@/lib/store-ui";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export async function generateMetadata(): Promise<Metadata> {
  const [settings, shop, seo, tracking] = await Promise.all([
    getThemeSettings(),
    getShop(),
    getSeoSettings(),
    getTrackingConfig(),
  ]);
  const homeSeo = seo.pages["/"];
  const title = homeSeo?.title || shop.homeTitle || shop.name;
  const description = homeSeo?.description || seo.defaultDescription || shop.description || shop.name;
  const ogImg = homeSeo?.image || seo.ogImage;
  const fav = seo.favicon || settings.favicon;
  const apple = seo.appleIcon || (fav ? imageUrl(fav) + "&width=180&height=180&crop=center" : "");

  const allowIndexing = !process.env.SITE_LOCK_PASSWORD && process.env.DISABLE_INDEXING !== "true";
  return {
    metadataBase: new URL(env.SITE_URL),
    title,
    description,
    robots: allowIndexing
      ? { index: true, follow: true }
      : {
          index: false,
          follow: false,
          nocache: true,
          googleBot: { index: false, follow: false },
        },
    verification: tracking.gscCode ? { google: tracking.gscCode } : undefined,
    openGraph: {
      siteName: shop.name,
      type: "website",
      title,
      description,
      ...(ogImg ? { images: [{ url: ogImg }] } : {}),
    },
    twitter: { card: "summary_large_image" },
    icons: fav
      ? {
          icon: fav.startsWith("/") || fav.startsWith("http")
            ? [{ url: fav }]
            : [
                { url: imageUrl(fav) + "&width=32&height=32&crop=center", sizes: "32x32", type: "image/png" },
                { url: imageUrl(fav) + "&width=192&height=192&crop=center", sizes: "192x192", type: "image/png" },
              ],
          ...(apple ? { apple: [{ url: apple, sizes: "180x180" }] } : {}),
        }
      : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, t, siteSettings, tracking, checkout, fmt] = await Promise.all([
    getThemeSettings(),
    getT(),
    getSiteSettings(),
    getTrackingConfig(),
    getCheckoutSettings(),
    getMoneyFormats(),
  ]);
  const announcements = (siteSettings.announcements ?? []).filter((x) => String(x).trim());
  const ui = resolveStoreUi((siteSettings as { ui?: unknown }).ui);
  const layoutVars = layoutCssVars(siteSettings.theme?.layout);
  const gaId = tracking.gaId || "";
  // snippets/css-variables.liquid
  const cssVars = `:root{--font-primary--family:"Work Sans",sans-serif;--font-primary--style:normal;--font-primary--weight:400;--page-width:${s.max_page_width};--page-margin:${s.min_page_margin}px;--color-background:${s.background_color};--color-foreground:${s.foreground_color};--color-brand:${s.brand_color || "#10b981"};--color-success:${s.success_color || "#e11d48"};--color-rating:${s.rating_color || "#fbbf24"};--style-border-radius-inputs:${s.input_corner_radius}px;}`;
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: cssVars + layoutVars }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Work+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap"
        />
      </head>
      <body>
        <NavigationProgress />
        <StoreUiProvider value={ui}>
        <CartProvider>
          <WishlistProvider labels={{ added: t("general.wishlist.added"), removed: t("general.wishlist.removed"), view: t("general.wishlist.view_link") }}>
            {announcements.length > 0 && (
              <div className="bg-zinc-950 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-white">
                {announcements.join("  ·  ")}
              </div>
            )}
            <NavProgress />
            <PhotoZoom />
            <SiteHeader />
            {children}
            <SiteFooter />
            <CartDrawer showColour={siteSettings.productPage?.showColour !== false} shippingFee={checkout.shippingFee} freeShippingOver={checkout.freeShippingOver} moneyFormat={fmt.money} />
          </WishlistProvider>
        </CartProvider>
        </StoreUiProvider>

        {tracking.gtmId && (
          <Script id="gtm" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${tracking.gtmId.replace(/'/g, "")}');`}
          </Script>
        )}
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
            <Script id="gtag" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId.replace(/'/g, "")}');`}
            </Script>
          </>
        )}
        {tracking.metaPixelId && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${tracking.metaPixelId.replace(/'/g, "")}');fbq('track','PageView');`}
          </Script>
        )}
        {tracking.clarityId && (
          <Script id="clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${tracking.clarityId.replace(/'/g, "")}");`}
          </Script>
        )}
      </body>
    </html>
  );
}

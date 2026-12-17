import "server-only";
import { sql } from "@/lib/db";
import { env } from "@/core/config/env";
import { getShop } from "@/lib/data/shop";
import { getThemeSettings } from "@/lib/theme/store";
import { imageUrl, str } from "@/lib/theme/settings";
import { starsOf } from "@/lib/rating";
import { stripHtml, getBlogArticles, type StoreArticle, type StoreBlog, type StorePage } from "@/lib/data/content";
import type { ProductPage } from "@/lib/data/product";
import type { CollectionPage } from "@/lib/data/collection";
import { metafieldTag, type MetaObject } from "@/lib/data/metafields";
import { ABOUT_URL, findAuthor, getAboutAuthorName, getBusinessFacts } from "@/lib/data/about";

/**
 * Port of snippets/seo-schema.liquid (rendered in layout/theme.liquid for every page type).
 * Each builder returns the JSON-LD objects of one page type, in the snippet's order.
 */

type Json = Record<string, unknown>;

/** Liquid `escape` */
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
/** Liquid `strip_newlines` */
const stripNewlines = (s: string) => s.replace(/\r?\n|\r/g, "");
/** Liquid `truncatewords` (Ruby `split(" ", n + 1)`: the text is returned unchanged when it has n words or fewer). */
function truncateWords(input: string, n: number): string {
  const words = input.split(/[ \t\n\v\f\r]+/).filter(Boolean);
  if (words.length <= n) return input;
  return words.slice(0, n).join(" ") + "...";
}
/** Liquid `date: '%Y-%m-%dT%H:%M:%SZ'`: shop-time (Dubai, UTC+4) clock with a literal Z, as the theme writes it. */
const shopTimeZ = (iso: string) => new Date(new Date(iso).getTime() + 4 * 3600_000).toISOString().slice(0, 19) + "Z";
/** `money_without_currency | remove: ','` */
const price = (n: number) => n.toFixed(2);

async function common() {
  const [shop, settings] = await Promise.all([getShop(), getThemeSettings()]);
  const domain = env.SITE_URL.replace(/\/$/, "");
  const abs = (u: string) => (!u ? u : /^https?:/.test(u) ? u : u.startsWith("//") ? `https:${u}` : `${domain}${u}`);
  const logoRef = str(settings, "logo");
  return {
    domain,
    abs,
    name: shop.name || "Vappods UAE",
    phone: shop.phone || "+971581499880",
    email: shop.email || "vapepods.ae@gmail.com",
    currency: shop.currency || "AED",
    logo: logoRef ? abs(imageUrl(logoRef, 600)) : `${domain}/cdn/shop/files/logo.png`,
  };
}

const ADDRESS = { "@type": "PostalAddress", streetAddress: "Al Barsha 1, Al Maheri Building", addressLocality: "Dubai", addressRegion: "Dubai", postalCode: "00000", addressCountry: "AE" };
const GEO = { "@type": "GeoCoordinates", latitude: 25.2048, longitude: 55.2708 };
const ALT_NAMES = ["Vape Pods", "Vape Pods UAE", "Vappods", "Vappods Dubai"];
const crumbs = (items: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
});

/** The shop's real profiles, as linked in the footer. */
async function sameAsLinks(phone: string): Promise<string[]> {
  const f = await getBusinessFacts().catch(() => null);
  const links = (f?.socials ?? []).map((l) => l.url);
  links.push(f?.whatsapp || `https://wa.me/${phone.replace(/[+ -]/g, "")}`);
  return [...new Set(links)];
}

/** An article author as a schema.org entity: a team is an Organization, a person a Person; the About profile is their page. */
async function authorEntity(name: string, c: Awaited<ReturnType<typeof common>>): Promise<Json> {
  const display = name.trim() || c.name;
  const [rec, aboutName] = await Promise.all([findAuthor(display), getAboutAuthorName()]);
  const isProfiled = !!aboutName && aboutName.trim().toLowerCase() === display.toLowerCase();
  const isTeam = /\bteam\b/i.test(display) || display.toLowerCase() === c.name.toLowerCase();
  const out: Json = { "@type": isTeam ? "Organization" : "Person", name: rec?.name || display };
  if (isProfiled) out.url = `${c.domain}${ABOUT_URL}`;
  if (rec?.role) out[isTeam ? "description" : "jobTitle"] = rec.role;
  if (rec?.photo) out[isTeam ? "logo" : "image"] = c.abs(rec.photo);
  if (rec?.expertise?.length) out.knowsAbout = rec.expertise;
  if (rec?.links?.length) out.sameAs = rec.links.map((l) => l.url);
  if (isTeam) out.parentOrganization = { "@id": `${c.domain}/#organization` };
  else out.worksFor = { "@id": `${c.domain}/#organization` };
  return out;
}

/* --------------------------------- home ---------------------------------- */

export async function homeJsonLd(): Promise<Json[]> {
  const c = await common();
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${c.domain}/#website`,
      url: c.domain,
      name: c.name,
      alternateName: ALT_NAMES,
      description: "Buy authentic pod kits and pods from Vaporesso, Uwell, OXVA, Voopoo and SMOK in Dubai & UAE with same-day express delivery at Vappods.ae.",
      inLanguage: "en-US",
      publisher: { "@id": `${c.domain}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${c.domain}/search?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${c.domain}/#organization`,
      name: c.name,
      legalName: "Vape Pods",
      alternateName: ALT_NAMES,
      url: c.domain,
      logo: { "@type": "ImageObject", "@id": `${c.domain}/#logo`, url: c.logo, caption: c.name },
      image: { "@id": `${c.domain}/#logo` },
      description: "Premium online vape store in Dubai and UAE offering 100% authentic pods, devices, disposable vapes, and accessories with express same-day delivery.",
      telephone: c.phone,
      email: c.email,
      address: ADDRESS,
      geo: GEO,
      contactPoint: [{ "@type": "ContactPoint", telephone: c.phone, email: c.email, contactType: "customer service", areaServed: "AE", availableLanguage: ["en", "ar"] }],
      sameAs: await sameAsLinks(c.phone),
    },
    {
      "@context": "https://schema.org",
      "@type": ["Store", "LocalBusiness"],
      "@id": `${c.domain}#store`,
      name: c.name,
      url: c.domain,
      telephone: c.phone,
      email: c.email,
      priceRange: "AED",
      currenciesAccepted: "AED",
      paymentAccepted: "Cash, Credit Card, Debit Card, Apple Pay, Cash on Delivery",
      image: c.logo,
      address: ADDRESS,
      geo: GEO,
      openingHours: "Mo-Su 00:00-23:59",
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" },
      ],
      areaServed: [
        ...["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"].map((name) => ({ "@type": "City", name })),
        { "@type": "Country", name: "United Arab Emirates" },
      ],
      hasMap: "https://maps.google.com/?q=Dubai+UAE",
    },
  ];
}

/* -------------------------------- product -------------------------------- */

/** Same sources as the visible card rating (product-card-rating), reviews without stars skipped. */
function productRating(mf: Record<string, unknown>) {
  const reviews = (Array.isArray(mf["custom.product_reviews"]) ? mf["custom.product_reviews"] : []) as MetaObject[];
  const rated = reviews.map((r) => ({ r, stars: starsOf(r?.fields?.stars) })).filter((x) => x.stars > 0);
  if (reviews.length) {
    const avg = rated.length ? Math.round((rated.reduce((s, x) => s + x.stars, 0) / rated.length) * 10) / 10 : 0;
    return { avg, count: rated.length, rated };
  }
  if (mf["reviews.rating"] != null) return { avg: Math.round(starsOf(mf["reviews.rating"]) * 10) / 10, count: Number(mf["reviews.rating_count"]) || 0, rated: [] };
  if (mf["custom.rating"] != null) return { avg: Math.round(starsOf(mf["custom.rating"]) * 10) / 10, count: Number(mf["custom.rating_count"]) || 0, rated: [] };
  return { avg: 0, count: 0, rated: [] };
}

export async function productJsonLd(p: ProductPage): Promise<Json[]> {
  const c = await common();
  const url = `${c.domain}${p.url}`;
  const variantId = p.variant?.id.split("/").pop() ?? "";
  const sku = variantId ? (await sql<{ sku: string }>("SELECT sku FROM variants WHERE id = $1", [variantId]))[0]?.sku : "";
  const description = escapeHtml(stripNewlines(stripHtml(p.descriptionHtml)));
  const validUntil = new Date(Date.now() + 365 * 86400_000).toISOString().slice(0, 10);
  const rating = productRating(p.metafields);
  const product: Json = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.title,
    url,
    description,
    category: p.productType || "Vape & E-Cigarettes",
    image: p.gallery.slice(0, 8).map((g) => c.abs(imageUrl(g.url, 1200))),
    brand: { "@type": "Brand", name: p.vendor || c.name },
    sku: sku || (variantId ? Number(variantId) : null),
    offers: {
      "@type": "Offer",
      "@id": `${url}#offer-${variantId}`,
      url: `${url}?variant=${variantId}`,
      priceCurrency: c.currency,
      price: price(p.variant?.price ?? p.price),
      priceValidUntil: validUntil,
      availability: `https://schema.org/${p.variant?.available ? "InStock" : "OutOfStock"}`,
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", "@id": `${c.domain}/#organization`, name: c.name, url: c.domain },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "AE",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "AED" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "AE" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
        },
      },
    },
  };
  if (rating.avg > 0 && rating.count > 0) {
    product.aggregateRating = { "@type": "AggregateRating", ratingValue: rating.avg, reviewCount: rating.count, bestRating: "5", worstRating: "1" };
  }
  if (rating.rated.length) {
    product.review = rating.rated.map(({ r, stars }) => ({
      "@type": "Review",
      author: { "@type": "Person", name: String(r.fields.customer_name ?? "") || "Verified buyer" },
      ...(r.fields.timestamp ? { datePublished: String(r.fields.timestamp) } : {}),
      reviewRating: { "@type": "Rating", ratingValue: stars, bestRating: "5", worstRating: "1" },
      reviewBody: r.fields.quote == null ? null : String(r.fields.quote),
    }));
  }
  const customSpecs = Array.isArray(p.metafields["vape.custom_specs"])
    ? (p.metafields["vape.custom_specs"] as { name?: unknown; value?: unknown }[])
        .filter((s) => s && typeof s === "object" && String(s.name ?? "").trim() && String(s.value ?? "").trim())
        .map((s) => ({ "@type": "PropertyValue", name: String(s.name).trim(), value: String(s.value).trim() }))
    : [];
  if (customSpecs.length) {
    product.additionalProperty = customSpecs;
  }

  const rawVapeFaqs = Array.isArray(p.metafields["vape.faqs"])
    ? (p.metafields["vape.faqs"] as { question?: unknown; answer?: unknown; position?: unknown }[])
        .filter((f) => f && typeof f === "object" && String(f.question ?? "").trim() && String(f.answer ?? "").trim())
        .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0))
        .map((f) => ({ question: stripHtml(String(f.question)).trim(), answer: stripHtml(String(f.answer)).trim() }))
    : [];
  const rawCustomFaqs = Array.isArray(p.metafields["custom.product_faq"])
    ? (p.metafields["custom.product_faq"] as MetaObject[])
        .map((m) => ({
          question: stripHtml(String(m?.fields?.question ?? "")).trim(),
          answer: stripHtml(metafieldTag(m?.fields?.answer)).trim(),
        }))
        .filter((f) => f.question && f.answer)
    : [];
  const faqEntries = rawVapeFaqs.length ? rawVapeFaqs : rawCustomFaqs;

  const out: Json[] = [
    product,
    // the theme has no collection context on /products/<handle>
    crumbs([["Home", c.domain], ["Products", `${c.domain}/collections/all`], [p.title, url]]),
    { "@context": "https://schema.org", "@type": "ItemPage", "@id": `${url}#webpage`, url, name: p.title, description },
  ];
  if (faqEntries.length) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqEntries.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  return out;
}

/* ------------------------------- collection ------------------------------ */

export async function collectionJsonLd(col: CollectionPage): Promise<Json[]> {
  const c = await common();
  const url = `${c.domain}${col.url}`;
  const t = escapeHtml(col.title);
  return [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: col.title,
      description: escapeHtml(stripHtml(col.descriptionHtml) || col.title),
      url,
      numberOfItems: col.productsCount,
      itemListElement: col.allProducts.slice(0, 16).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: p.title,
          url: `${c.domain}${p.url}`,
          image: p.image ? c.abs(imageUrl(p.image.url, 800)) : null,
          offers: {
            "@type": "Offer",
            priceCurrency: c.currency,
            price: price(p.variant?.price ?? p.price),
            availability: `https://schema.org/${p.variant?.available ? "InStock" : "OutOfStock"}`,
          },
        },
      })),
    },
    crumbs([["Home", c.domain], ["Collections", `${c.domain}/collections`], [col.title, url]]),
  ];
}

/* ------------------------------ blog / article ---------------------------- */

export async function articleJsonLd(blog: StoreBlog, a: StoreArticle): Promise<Json[]> {
  const c = await common();
  const url = `${c.domain}${a.url}`;
  const excerptOrContent = a.excerptHtml.trim() ? a.excerptHtml : a.bodyHtml;
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: a.title,
      description: escapeHtml(truncateWords(stripHtml(excerptOrContent), 40)),
      inLanguage: "en",
      image: [a.image ? c.abs(imageUrl(a.image.url, 1200)) : c.logo],
      datePublished: shopTimeZ(a.publishedAt),
      dateModified: shopTimeZ(a.updatedAt || a.publishedAt),
      author: await authorEntity(a.author, c),
      publisher: { "@type": "Organization", "@id": `${c.domain}/#organization`, name: c.name, logo: { "@type": "ImageObject", url: c.logo } },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
    },
    crumbs([["Home", c.domain], [blog.title, `${c.domain}${blog.url}`], [a.title, url]]),
  ];
}

export async function blogJsonLd(blog: StoreBlog): Promise<Json[]> {
  const c = await common();
  const { articles } = await getBlogArticles(Number(blog.id), 1, 12);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: blog.title,
      url: `${c.domain}${blog.url}`,
      publisher: { "@type": "Organization", name: c.name },
      blogPost: articles.map((a) => ({ "@type": "BlogPosting", headline: a.title, url: `${c.domain}${a.url}`, datePublished: shopTimeZ(a.publishedAt) })),
    },
    crumbs([["Home", c.domain], [blog.title, `${c.domain}${blog.url}`]]),
  ];
}

/* ---------------------------------- pages --------------------------------- */

export async function pageJsonLd(page: StorePage): Promise<Json[]> {
  const c = await common();
  const url = `${c.domain}/pages/${page.handle}`;
  const type = page.handle.includes("about") ? "AboutPage" : page.handle.includes("contact") ? "ContactPage" : "WebPage";
  const out: Json[] = [
    {
      "@context": "https://schema.org",
      "@type": type,
      "@id": `${url}#webpage`,
      url,
      name: page.title,
      description: truncateWords(stripHtml(page.bodyHtml), 35) || page.seo.description || undefined,
      publisher: { "@type": "Organization", "@id": `${c.domain}/#organization`, name: c.name },
    },
  ];
  const aboutName = page.handle.includes("about") ? await getAboutAuthorName() : null;
  if (aboutName) {
    const team = await authorEntity(aboutName, c);
    Object.assign(out[0], {
      about: { "@id": `${c.domain}/#organization` },
      mainEntity: { ...team, "@id": `${url}#team` },
      inLanguage: "en",
    });
    out.push({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${c.domain}/#organization`,
      name: c.name,
      url: c.domain,
      logo: c.logo,
      email: c.email,
      telephone: c.phone,
      address: ADDRESS,
      areaServed: "AE",
      knowsAbout: (team.knowsAbout as string[] | undefined) ?? undefined,
      sameAs: await sameAsLinks(c.phone),
    });
  }
  if (page.handle.includes("contact")) {
    out.push({
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: "Contact Vappods UAE",
      url,
      mainEntity: {
        "@type": "Store",
        name: c.name,
        telephone: c.phone,
        email: c.email,
        address: { "@type": "PostalAddress", streetAddress: "Al Barsha 1, Al Maheri Building", addressLocality: "Dubai", addressRegion: "Dubai", addressCountry: "AE" },
      },
    });
  }
  out.push(crumbs([["Home", c.domain], [page.title, url]]));
  return out;
}

/* ---------------------------------- cart ---------------------------------- */

export async function cartJsonLd(): Promise<Json[]> {
  const c = await common();
  return [
    { "@context": "https://schema.org", "@type": "WebPage", name: "Shopping Cart", url: `${c.domain}/cart` },
    crumbs([["Home", c.domain], ["Cart", `${c.domain}/cart`]]),
  ];
}

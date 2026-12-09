import "server-only";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { VISIBLE } from "./products";
import { getBlogAuthors, type BlogAuthor } from "./site-config";
import { getShop } from "./shop";
import { getGroupSection, getTemplate } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";

/** The About page that carries the author profile, and the URL bylines link to. */
export const ABOUT_TEMPLATE = "page.about-us";
export const ABOUT_URL = "/pages/about-us";
export const DEFAULT_ABOUT_AUTHOR = "Vape Pods Team";

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Name of the author the About page profiles (its about-profile section), or null when the page has none. */
export async function getAboutAuthorName(): Promise<string | null> {
  const t = await getTemplate(ABOUT_TEMPLATE).catch(() => null);
  if (!t) return null;
  for (const id of t.order ?? []) {
    const s = t.sections?.[id];
    if (s && s.type === "about-profile" && !s.disabled) return str(s.settings, "author") || DEFAULT_ABOUT_AUTHOR;
  }
  return null;
}

/** The saved author record for a byline name (Admin → Articles → Authors). */
export async function findAuthor(name: string): Promise<BlogAuthor | undefined> {
  const authors = await getBlogAuthors().catch(() => [] as BlogAuthor[]);
  return authors.find((a) => sameName(a.name, name) || sameName(a.slug, name));
}

/** Live shop numbers for the profile: kits on sale and how many brands they come from. */
export const getShopCounts = cached(
  async (): Promise<{ kits: number; brands: number }> => {
    const r = await sql<{ kits: string; brands: string }>(
      `SELECT count(*)::text AS kits, count(DISTINCT lower(nullif(trim(p.vendor), '')))::text AS brands FROM products p WHERE ${VISIBLE}`,
    );
    return { kits: Number(r[0]?.kits ?? 0), brands: Number(r[0]?.brands ?? 0) };
  },
  "about-shop-counts",
  [TAGS.products],
);

export type BusinessFacts = {
  name: string; email: string; phone: string; hours: string; address: string; mapUrl: string; whatsapp: string;
  socials: { label: string; url: string }[];
};

const SOCIAL_LABEL = (url: string) =>
  /instagram\./i.test(url) ? "Instagram" : /facebook\./i.test(url) ? "Facebook" : /pinterest\./i.test(url) ? "Pinterest" : /tiktok\./i.test(url) ? "TikTok"
    : /youtube\./i.test(url) ? "YouTube" : /(x|twitter)\.com/i.test(url) ? "X" : /wa\.me|whatsapp/i.test(url) ? "WhatsApp" : "Website";

/** Contact details as the site already shows them: shop settings, the Contact page and the footer. */
export async function getBusinessFacts(): Promise<BusinessFacts> {
  const [shop, contact, footer] = await Promise.all([
    getShop().catch(() => null),
    getTemplate("page.contact").catch(() => null),
    getGroupSection("footer-group", "footer").catch(() => null),
  ]);
  const cs = Object.values(contact?.sections ?? {}).find((s) => s.type === "contact-us")?.settings;
  const fs = footer?.settings;
  const urls = ["instagram_url", "facebook_url", "tiktok_url", "youtube_url", "twitter_url", "pinterest_url"]
    .map((k) => str(fs, k))
    .filter((u) => /^https:\/\//.test(u));
  return {
    name: shop?.name || "Vape Pods",
    email: shop?.email || str(cs, "email"),
    phone: str(cs, "phone"),
    hours: str(cs, "phone_sub"),
    address: str(fs, "address"),
    mapUrl: str(fs, "map_link_url"),
    whatsapp: str(fs, "whatsapp_url"),
    socials: [...new Set(urls)].map((url) => ({ label: SOCIAL_LABEL(url), url })),
  };
}

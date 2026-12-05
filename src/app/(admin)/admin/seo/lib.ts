import "server-only";
import { sql } from "@/lib/db";

export interface PageSeo {
  title?: string;
  description?: string;
  image?: string;
}

export interface SeoSettings {
  pages: Record<string, PageSeo>;
  favicon?: string;
  appleIcon?: string;
}

export const SEO_PAGES: { path: string; label: string }[] = [
  { path: "/", label: "Home page" },
  { path: "/collections", label: "Shop all (all categories)" },
  { path: "/blogs", label: "Blog" },
  { path: "/pages/about", label: "About us" },
  { path: "/pages/contact", label: "Contact" },
  { path: "/pages/privacy-policy", label: "Privacy policy" },
  { path: "/pages/terms-conditions", label: "Terms & conditions" },
];

export async function readSeoSettings(): Promise<SeoSettings> {
  try {
    const r = await sql<{ value: SeoSettings }>("SELECT value FROM settings WHERE key = 'seo_settings'");
    const v = r[0]?.value;
    return { pages: v?.pages || {}, favicon: v?.favicon || "", appleIcon: v?.appleIcon || "" };
  } catch {
    return { pages: {} };
  }
}

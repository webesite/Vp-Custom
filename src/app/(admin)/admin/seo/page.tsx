import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { SettingsNav } from "../_components/settings-nav";
import { PageHeader } from "../_components/ui";
import { readSeoSettings, SEO_PAGES } from "./lib";
import { SeoEditor } from "./seo-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `SEO | ${ADMIN_BRAND.adminTitle}` };

const CURRENT: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Vape Pods UAE | Premium Pod Systems, Disposables & E-Liquids",
    description: "Discover authentic pod systems, disposable vapes, IQOS TEREA sticks, and e-liquids across Dubai, Abu Dhabi, and the UAE.",
  },
  "/collections": {
    title: "Shop All Vapes, Pods & E-Liquids | Vape Pods UAE",
    description: "Browse our complete collection of authentic pod systems, disposable vapes, and e-liquids with fast UAE delivery.",
  },
  "/blogs": {
    title: "Blog & Buying Guides | Vape Pods UAE",
    description: "Vaping guides, safety tips, flavour advice and UAE updates.",
  },
  "/pages/about": {
    title: "About Us | Vape Pods UAE",
    description: "Learn about Vape Pods UAE and our commitment to 100% authentic products and fast delivery across the Emirates.",
  },
  "/pages/contact": {
    title: "Contact Us | Vape Pods UAE",
    description: "Get in touch with Vape Pods UAE customer support.",
  },
  "/pages/privacy-policy": {
    title: "Privacy Policy | Vape Pods UAE",
    description: "How Vape Pods UAE collects, uses and protects your personal information.",
  },
  "/pages/terms-conditions": {
    title: "Terms & Conditions | Vape Pods UAE",
    description: "Terms and conditions for shopping with Vape Pods UAE.",
  },
};

export default async function SeoPage() {
  await guard();
  const s = await readSeoSettings();
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae").replace(/\/$/, "");
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active="seo" />
      </aside>
      <div className="min-w-0">
        <PageHeader
          title="SEO & site icon"
          subtitle="Google title and description for the main pages, the picture shown when a link is shared, and the browser / phone icon. Empty = the page keeps its current text. Products, categories, blog posts and info pages have their own SEO box in their editor."
        />
        <SeoEditor initial={s} pages={SEO_PAGES} site={site} current={CURRENT} />
      </div>
    </div>
  );
}

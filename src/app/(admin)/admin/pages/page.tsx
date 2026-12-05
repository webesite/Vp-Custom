import { sql } from "@/lib/db";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { loadTemplateForEditor } from "@/lib/admin/template-editor";
import { PageHeader } from "../_components/ui";
import { PagesEditor, type P } from "./pages-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `Pages | ${ADMIN_BRAND.adminTitle}` };

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default async function PagesPage() {
  await guard();
  const rows = await sql<{
    id: string;
    handle: string;
    title: string;
    body_html: string;
    template_suffix: string | null;
    seo_title: string | null;
    seo_description: string | null;
    published: boolean;
    vm_template: string | null;
    vm_banner: string | null;
    vm_faqs: string | null;
  }>(
    `SELECT p.id::text, p.handle, p.title, p.body_html, p.template_suffix,
            p.seo_title, p.seo_description, p.published,
            max(m.value) FILTER (WHERE m.key = 'template') AS vm_template,
            max(m.value) FILTER (WHERE m.key = 'banner') AS vm_banner,
            max(m.value) FILTER (WHERE m.key = 'faqs') AS vm_faqs
       FROM pages p
       LEFT JOIN metafields m ON m.owner_type = 'page' AND m.owner_id = p.id AND m.namespace = 'vm'
      GROUP BY p.id
      ORDER BY (p.handle IN ('about', 'privacy-policy', 'terms-conditions', 'contact')) DESC, lower(p.title)`
  );

  const pages: P[] = rows.map((p) => {
    const tplRaw = p.vm_template || p.template_suffix || "text";
    const template: P["template"] = tplRaw === "banner" || tplRaw === "faq" ? tplRaw : "text";
    const b = parseJson<Partial<P["banner"]>>(p.vm_banner, {});
    const faqsRaw = parseJson<unknown[]>(p.vm_faqs, []);
    return {
      id: p.id,
      handle: p.handle,
      title: p.title,
      body: p.body_html || "",
      template,
      published: p.published,
      custom: !["about", "privacy-policy", "terms-conditions", "contact"].includes(p.handle),
      seo: { title: p.seo_title || "", description: p.seo_description || "" },
      banner: {
        image: b.image || "",
        heading: b.heading || "",
        text: b.text || "",
        buttonText: b.buttonText || "",
        buttonLink: b.buttonLink || "",
      },
      faqs: Array.isArray(faqsRaw)
        ? faqsRaw.map((f) => {
            const item = (f && typeof f === "object" ? f : {}) as { q?: string; a?: string };
            return { q: item.q || "", a: item.a || "" };
          })
        : [],
    };
  });

  const wholesaleSections = await loadTemplateForEditor("templates/page.wholesale.json").catch(() => []);

  return (
    <>
      <PageHeader
        title="Pages"
        subtitle="Info pages. New page: pick a template (text, banner + text, or questions & answers). Extra blocks on About / Contact (values, stats, contact cards) are under Settings → Info pages."
      />
      <PagesEditor
        key={pages.map((p) => p.id).join(",")}
        pages={pages}
        brandName={ADMIN_BRAND.fullName}
        wholesaleSections={wholesaleSections}
      />
    </>
  );
}

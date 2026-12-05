import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { loadTemplateForEditor } from "@/lib/admin/template-editor";
import { PageHeader } from "../../_components/ui";
import { TemplateSectionsEditor } from "../../_components/template-sections-editor";
import { loadContentMetaobjects, productOptionsLite } from "../lib";
import { ContentTabs } from "../tabs";
import { SectionsEditor } from "./sections-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `Home sections | ${ADMIN_BRAND.adminTitle}` };

const parseList = (v: string | undefined): string[] => {
  try {
    const x: unknown = JSON.parse(v || "[]");
    return Array.isArray(x) ? x.map(String) : [];
  } catch {
    return [];
  }
};

export default async function SectionsPage() {
  await guard();
  const [mos, products, homeSections] = await Promise.all([
    loadContentMetaobjects("home_section"),
    productOptionsLite(),
    loadTemplateForEditor("templates/index.json"),
  ]);
  const sections = mos
    .filter((m) => m.fields.section_key)
    .map((m) => ({
      id: m.id,
      key: m.fields.section_key,
      title: m.fields.title || "",
      subtitle: m.fields.subtitle || "",
      badgeText: m.fields.badge_text || "",
      productIds: parseList(m.fields.products),
    }));
  return (
    <>
      <PageHeader title="Homepage content" subtitle="Customize every homepage section in the exact top-to-bottom order shown on the storefront." />
      <ContentTabs active="/admin/content/sections" />
      <div className="space-y-8">
        <TemplateSectionsEditor
          filename="templates/index.json"
          sections={homeSections}
          title="All Homepage Sections (Frontend Order)"
          subtitle="Click any section to edit headings, descriptions, images, cards, or hide/show it."
        />
        {sections.length > 0 && (
          <div>
            <h2 className="mb-2 text-base font-semibold text-slate-900">Featured Product Row Overrides</h2>
            <SectionsEditor sections={sections} products={products} />
          </div>
        )}
      </div>
    </>
  );
}

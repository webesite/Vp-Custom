import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../../_components/ui";
import { loadContentMetaobjects } from "../lib";
import { ShowcaseManager } from "../managers";
import { ContentTabs } from "../tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: `Brand cards | ${ADMIN_BRAND.adminTitle}` };

export default async function CardsPage() {
  await guard();
  const items = (await loadContentMetaobjects("showcase_card")).map((m) => ({
    id: m.id,
    values: {
      sectionKey: m.fields.section_key || "",
      title: m.fields.title || "",
      price: m.fields.price || "",
      revs: m.fields.revs || "",
      badge: m.fields.badge || "",
      brand: m.fields.brand || "",
      imageUrl: m.fields.image_url || "",
      position: Number(m.fields.position || 0),
    },
  }));
  return (
    <>
      <PageHeader title="Homepage content" subtitle="The TEREA / JUUL showcase cards on the homepage, grouped by where they appear." />
      <ContentTabs active="/admin/content/cards" />
      <ShowcaseManager items={items} />
    </>
  );
}

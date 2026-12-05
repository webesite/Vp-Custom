import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../../_components/ui";
import { loadContentMetaobjects } from "../lib";
import { HeroManager } from "../managers";
import { ContentTabs } from "../tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: `Hero slides | ${ADMIN_BRAND.adminTitle}` };

export default async function HeroPage() {
  await guard();
  const items = (await loadContentMetaobjects("hero_slide")).map((m) => ({
    id: m.id,
    values: {
      title: m.fields.title || "",
      description: m.fields.description || "",
      badge: m.fields.badge || "",
      buttonText: m.fields.button_text || "",
      buttonLink: m.fields.button_link || "",
      position: Number(m.fields.position || 0),
      image: m.files.image || "",
      imageFileId: m.fields.image || "",
    },
  }));
  return (
    <>
      <PageHeader title="Homepage content" subtitle="The big slider at the top of the homepage. Use the arrows to change the order." />
      <ContentTabs active="/admin/content/hero" />
      <HeroManager items={items} />
    </>
  );
}

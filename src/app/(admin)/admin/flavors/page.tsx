import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../_components/ui";
import { loadContentMetaobjects } from "../content/lib";
import { FlavorManager } from "../content/managers";

export const dynamic = "force-dynamic";
export const metadata = { title: `Flavours | ${ADMIN_BRAND.adminTitle}` };

export default async function FlavorsPage() {
  await guard();
  const items = (await loadContentMetaobjects("flavor")).map((m) => ({
    id: m.id,
    values: {
      name: m.fields.name || "",
      color: m.fields.color || "#10b981",
      inStock: m.fields.in_stock !== "false",
      image: m.files.image || (/^(\/|https?:)/.test(m.fields.image || "") ? m.fields.image : ""),
      imageFileId: (m.fields.image || "").startsWith("gid://") ? m.fields.image : "",
    },
  }));
  return (
    <>
      <PageHeader title="Flavours" subtitle="Flavour list used by the product editor and the flavour picker on product pages." />
      <FlavorManager items={items} />
    </>
  );
}

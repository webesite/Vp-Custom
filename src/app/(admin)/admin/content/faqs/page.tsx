import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../../_components/ui";
import { loadContentMetaobjects } from "../lib";
import { FaqManager } from "../managers";
import { ContentTabs } from "../tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: `FAQs | ${ADMIN_BRAND.adminTitle}` };

export default async function FaqsPage() {
  await guard();
  const items = (await loadContentMetaobjects("faq_item")).map((m) => ({
    id: m.id,
    values: {
      question: m.fields.question || "",
      answer: m.fields.answer || "",
      position: Number(m.fields.position || 0),
    },
  }));
  return (
    <>
      <PageHeader title="Homepage content" subtitle="Questions in the homepage FAQ block. Product and collection FAQs are edited on the product / collection." />
      <ContentTabs active="/admin/content/faqs" />
      <FaqManager items={items} />
    </>
  );
}

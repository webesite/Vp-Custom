import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../../_components/ui";
import { loadContentMetaobjects } from "../lib";
import { TestimonialManager } from "../managers";
import { ContentTabs } from "../tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: `Testimonials | ${ADMIN_BRAND.adminTitle}` };

export default async function TestimonialsPage() {
  await guard();
  const items = (await loadContentMetaobjects("testimonial")).map((m) => ({
    id: m.id,
    values: {
      name: m.fields.name || "",
      role: m.fields.role || "",
      title: m.fields.title || "",
      review: m.fields.review || "",
      position: Number(m.fields.position || 0),
    },
  }));
  return (
    <>
      <PageHeader title="Homepage content" subtitle="Customer testimonials shown on the homepage." />
      <ContentTabs active="/admin/content/testimonials" />
      <TestimonialManager items={items} />
    </>
  );
}

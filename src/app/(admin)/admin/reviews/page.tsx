import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../_components/ui";
import { loadContentMetaobjects, productOptionsLite } from "../content/lib";
import { ProductReviewManager } from "../content/managers";

export const dynamic = "force-dynamic";
export const metadata = { title: `Product reviews | ${ADMIN_BRAND.adminTitle}` };

export default async function ReviewsPage() {
  await guard();
  const [mos, products] = await Promise.all([loadContentMetaobjects("vm_product_review"), productOptionsLite()]);
  const items = mos.map((m) => ({
    id: m.id,
    values: {
      product: m.fields.product || "",
      author: m.fields.author || "",
      rating: Number(m.fields.rating || 5),
      title: m.fields.title || "",
      body: m.fields.body || "",
      verified: m.fields.verified !== "false",
      position: Number(m.fields.position || 0),
    },
  }));
  return (
    <>
      <PageHeader title="Product reviews" subtitle="All product reviews in one place, grouped by product." />
      <ProductReviewManager items={items} products={products.map((p) => ({ id: p.id, title: p.title }))} />
    </>
  );
}

import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { editorContext, getAdminProductDetail } from "../editor/data";
import { ProductForm } from "../editor/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: `Add product | ${ADMIN_BRAND.adminTitle}` };

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await guard();
  const sp = await searchParams;
  const dup = /^\d+$/.test(sp.duplicate || "") ? sp.duplicate : undefined;
  const [ctx, source] = await Promise.all([
    editorContext(),
    dup ? getAdminProductDetail(dup).catch(() => null) : Promise.resolve(null),
  ]);
  return <ProductForm key={dup || "new"} ctx={ctx} duplicateOf={source || undefined} />;
}

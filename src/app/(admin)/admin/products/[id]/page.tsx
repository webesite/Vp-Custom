import { notFound } from "next/navigation";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { editorContext, getAdminProductDetail } from "../editor/data";
import { ProductForm } from "../editor/product-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: `Product ${(await params).id} | ${ADMIN_BRAND.adminTitle}` };
}

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await guard();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const saved = (await searchParams).saved || "";
  const [detail, ctx] = await Promise.all([
    getAdminProductDetail(id).catch(() => null),
    editorContext(),
  ]);
  if (!detail) notFound();
  return <ProductForm key={`${detail.id}:${saved}`} ctx={ctx} detail={detail} justSaved={!!saved} />;
}

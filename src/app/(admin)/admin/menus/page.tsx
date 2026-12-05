import { guard } from "@/lib/admin/guard";
import { listMenus } from "@/lib/admin/content";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { Notice, load, sp1, type SP } from "@/components/admin/ui";
import { PageHeader } from "../_components/ui";
import { MenuEditorClient } from "./menu-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `Menus | ${ADMIN_BRAND.adminTitle}` };

export default async function MenusPage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const { data, error } = await load(() => listMenus());

  return (
    <div className="space-y-4">
      <PageHeader title="Navigation menus" subtitle="Edit header, footer, and dropdown links visually." />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || error || undefined} />
      <MenuEditorClient menus={data ?? []} />
    </div>
  );
}

import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getSetting } from "@/lib/data/shop";
import { sql } from "@/lib/db";
import { Notice, sp1, type SP } from "@/components/admin/ui";
import { isInventoryTracked } from "../stock/data";
import { SettingsEditor } from "./settings-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `Settings | ${ADMIN_BRAND.adminTitle}` };

export default async function SettingsPage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const tab = sp1(sp.tab) || "store";

  const [shop, money, checkout, siteRows, collections, tracked] = await Promise.all([
    getSetting("shop"),
    getSetting("money_formats"),
    getSetting("checkout"),
    sql<{ value: Record<string, unknown> }>("SELECT value FROM settings WHERE key = 'site_settings'").catch(() => []),
    sql<{ handle: string; title: string }>("SELECT handle, title FROM collections ORDER BY title").catch(() => []),
    isInventoryTracked(),
  ]);

  const siteSettings = siteRows[0]?.value ?? {};

  return (
    <>
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err)} />
      <SettingsEditor
        tab={tab}
        tracked={tracked}
        settings={JSON.parse(JSON.stringify(siteSettings))}
        shop={shop}
        money={money}
        checkout={checkout}
        collections={collections.map((c) => ({ value: c.handle, label: c.title }))}
      />
    </>
  );
}

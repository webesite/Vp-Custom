import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getSetting } from "@/lib/data/shop";
import { sql } from "@/lib/db";
import { Notice, sp1, type SP } from "@/components/admin/ui";
import { isInventoryTracked } from "../stock/data";
import { SettingsEditor } from "./settings-editor";
import { clearSiteCacheAction } from "./cache-actions";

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
      <form action={clearSiteCacheAction} className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">Clear site cache</p>
          <p className="text-xs text-slate-600">Seeing old text or images on the live shop? Clear the cache so every page loads the latest content.</p>
        </div>
        <button type="submit" className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
          Clear cache now
        </button>
      </form>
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

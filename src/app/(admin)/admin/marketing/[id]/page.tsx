import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { getCampaignFull, getMarketingSettings, loadProductCards } from "../lib";
import { CampaignEditor } from "./campaign-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: `Campaign | ${ADMIN_BRAND.adminTitle}` };

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  await guard();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const data = await getCampaignFull(id);
  if (!data) notFound();
  const { campaign: c, stats } = data;
  const [settings, products, cities, brands] = await Promise.all([
    getMarketingSettings(),
    loadProductCards(c.products),
    sql<{ city: string }>("SELECT DISTINCT shipping_address->>'city' AS city FROM orders WHERE shipping_address->>'city' <> '' ORDER BY 1").catch(() => []),
    sql<{ vendor: string }>("SELECT DISTINCT vendor FROM products WHERE status = 'active' AND vendor <> '' ORDER BY 1").catch(() => []),
  ]);
  return (
    <CampaignEditor
      initial={c}
      stats={stats}
      ready={settings.enabled && settings.providerApproved}
      dailyLimit={settings.dailyLimit}
      initialProducts={products}
      cities={cities.map((x) => x.city).filter(Boolean)}
      brands={brands.map((x) => x.vendor).filter(Boolean)}
    />
  );
}

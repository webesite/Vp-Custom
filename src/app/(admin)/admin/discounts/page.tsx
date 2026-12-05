import { getDiscounts } from "@/lib/admin/extras";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { PageHeader } from "../_components/ui";
import { SettingsNav } from "../_components/settings-nav";
import { DiscountsClient } from "./discounts-client";

export const dynamic = "force-dynamic";
export const metadata = { title: `Discounts | ${ADMIN_BRAND.adminTitle}` };

export default async function DiscountsPage() {
  const list = await getDiscounts();
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active="discounts" />
      </aside>
      <div className="min-w-0">
        <PageHeader title="Discounts" subtitle="Manage promo codes and discount rules." />
        <DiscountsClient initial={list} />
      </div>
    </div>
  );
}

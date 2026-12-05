import { getTracking } from "@/lib/admin/extras";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { PageHeader } from "../_components/ui";
import { SettingsNav } from "../_components/settings-nav";
import { TrackingForm } from "./tracking-form";

export const dynamic = "force-dynamic";
export const metadata = { title: `Tracking & verification | ${ADMIN_BRAND.adminTitle}` };

export default async function TrackingPage() {
  const cfg = await getTracking();
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active="tracking" />
      </aside>
      <div className="min-w-0">
        <PageHeader
          title="Tracking & verification"
          subtitle="Google Analytics, Search Console, Tag Manager, Meta Pixel and Microsoft Clarity. Paste the id, Save, then Check on website."
        />
        <TrackingForm initial={cfg} />
      </div>
    </div>
  );
}

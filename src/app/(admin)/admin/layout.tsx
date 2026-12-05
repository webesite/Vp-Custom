import type { Metadata } from "next";
import "./admin.css";
import { currentAdmin } from "@/lib/admin/auth";
import { ADMIN_BRAND, isAdminDemoMode } from "@/lib/admin/brand";
import { can } from "@/lib/admin/staff";
import { STATUS_SQL } from "@/lib/admin/order-workflow";
import { getSiteSettings } from "@/lib/data/site-config";
import { getThemeSettings } from "@/lib/theme/store";
import { imageUrl } from "@/lib/theme/settings";
import { sql } from "@/lib/db";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import { AdminShell } from "./_components/shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: `Admin · ${ADMIN_BRAND.name}`, template: `%s · ${ADMIN_BRAND.adminTitle}` },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await currentAdmin().catch(() => null);
  let newOrders = 0;
  if (me && can(me, "orders.view")) {
    const rows = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM orders o WHERE ${STATUS_SQL} = 'new'`).catch(() => []);
    newOrders = parseInt(rows[0]?.n || "0", 10) || 0;
  }

  const [siteSettings, themeSettings] = await Promise.all([
    getSiteSettings().catch(() => null),
    getThemeSettings().catch(() => null),
  ]);
  const logoUrl =
    siteSettings?.logoUrl ||
    (themeSettings?.logo ? imageUrl(themeSettings.logo, 400) : "") ||
    "/media/vape_pods_logo_90b1d9f8-c203-4ede-bc59-4746a4f1336a.png";

  return (
    <html lang="en">
      <body className="vp-admin">
        <NavigationProgress />
        {me ? (
          <AdminShell newOrders={newOrders} me={{ name: me.name, isOwner: me.isOwner, perms: me.perms }} demoMode={isAdminDemoMode()} logoUrl={logoUrl}>
            {children}
          </AdminShell>
        ) : (
          <main>{children}</main>
        )}
      </body>
    </html>
  );
}

import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { sql } from "@/lib/db";
import type { Redirect } from "@/lib/admin/redirects";
import { PageHeader } from "../_components/ui";
import { SettingsNav } from "../_components/settings-nav";
import { RedirectsClient } from "./redirects-client";

export const dynamic = "force-dynamic";
export const metadata = { title: `Redirects | ${ADMIN_BRAND.adminTitle}` };

export default async function RedirectsPage() {
  await guard();
  const list = await sql<Redirect>("SELECT id::text, path, target FROM redirects ORDER BY path").catch(() => []);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active="redirects" />
      </aside>
      <div className="min-w-0">
        <PageHeader
          title="URL redirects"
          subtitle="Old addresses that forward visitors (and Google) to a new page with a permanent 301. Changes are live within a minute."
        />
        <RedirectsClient list={list} />
      </div>
    </div>
  );
}

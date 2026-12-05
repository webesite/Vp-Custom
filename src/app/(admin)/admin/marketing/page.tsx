import Link from "next/link";
import { AlertTriangle, Megaphone, Settings2, Users } from "lucide-react";
import { sql } from "@/lib/db";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { getMarketingSettings, listCampaignsWithStats, subscriberCounts } from "./lib";
import { CampaignList, MarketingSettingsForm, SubscriberTable } from "./marketing-client";

export const dynamic = "force-dynamic";
export const metadata = { title: `Email marketing | ${ADMIN_BRAND.adminTitle}` };

export default async function MarketingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const tab = sp.tab === "subscribers" || sp.tab === "settings" ? sp.tab : "campaigns";
  const status = sp.status === "unsubscribed" ? "unsubscribed" : "subscribed";
  const q = (sp.q || "").trim().slice(0, 80);

  const [settings, counts, campaigns, subs, today] = await Promise.all([
    getMarketingSettings(),
    subscriberCounts(),
    tab === "campaigns" ? listCampaignsWithStats() : Promise.resolve([]),
    tab === "subscribers"
      ? sql<{ email: string; name: string; status: string; source: string; created_at: Date; orders: number }>(
          `SELECT s.email, s.name, s.status, s.source, s.created_at,
                  (SELECT count(*) FROM orders o WHERE lower(o.email) = lower(s.email))::int AS orders
             FROM subscribers s
            WHERE s.status = $1 ${q ? "AND (s.email ILIKE $2 OR s.name ILIKE $2)" : ""}
            ORDER BY s.created_at DESC LIMIT 300`,
          q ? [status, `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`] : [status],
        )
      : Promise.resolve([]),
    sql<{ n: string }>(
      "SELECT count(*)::text AS n FROM campaign_recipients WHERE status = 'sent' AND sent_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Dubai') AT TIME ZONE 'Asia/Dubai'",
    ).catch(() => [{ n: "0" }]),
  ]);

  const tabs = [
    { key: "campaigns", label: "Campaigns", icon: Megaphone },
    { key: "subscribers", label: `Subscribers (${counts.subscribed})`, icon: Users },
    { key: "settings", label: "Settings", icon: Settings2 },
  ];
  const ready = settings.enabled && settings.providerApproved;

  return (
    <div className="flex flex-col gap-5">
      <div className="vm-hero flex flex-wrap items-center gap-4 px-5 py-5">
        <span className="vm-hero-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600">
          <Megaphone size={22} />
        </span>
        <div className="min-w-[220px] flex-1">
          <h1 className="text-lg font-bold text-slate-800">Email marketing</h1>
          <p className="text-sm text-slate-500">Send offers and new arrivals to people who said yes. Every email has an unsubscribe link.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className={`rounded-full px-2.5 py-1 font-semibold ${ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {ready ? "Sending is on" : "Not sending yet"}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
            Today {today[0]?.n || 0} / {settings.dailyLimit}
          </span>
        </div>
      </div>

      {!settings.providerApproved && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>
            Confirm your email provider approved promotional vape offers in the{" "}
            <Link href="/admin/marketing?tab=settings" className="font-semibold underline">
              Settings
            </Link>{" "}
            tab before sending live campaigns. You can prepare campaigns and send tests now.
          </p>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-100 bg-white p-1.5 shadow-sm">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/marketing?tab=${t.key}`}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === t.key ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <t.icon size={16} /> {t.label}
          </Link>
        ))}
      </div>

      {tab === "campaigns" && <CampaignList campaigns={campaigns} />}
      {tab === "subscribers" && (
        <SubscriberTable
          rows={subs.map((s) => ({
            email: s.email,
            name: s.name || "",
            status: s.status,
            source: s.source || "",
            consentAt: s.created_at ? s.created_at.toISOString() : "",
            orders: s.orders,
          }))}
          counts={counts}
          status={status}
          q={q}
        />
      )}
      {tab === "settings" && <MarketingSettingsForm initial={settings} />}
    </div>
  );
}

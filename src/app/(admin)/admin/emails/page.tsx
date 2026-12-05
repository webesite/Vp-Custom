import Link from "next/link";
import { CheckCircle2, FileText, Inbox, Mail, Settings2, XCircle } from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getSmtpSetting } from "@/lib/admin/extras";
import { sql } from "@/lib/db";
import { SettingsNav } from "../_components/settings-nav";
import { DEFAULT_TEMPLATES, PLACEHOLDERS, TEMPLATE_INFO, type EmailEvent, type EmailSettings, type EmailTemplate } from "./config";
import { EmailSetup } from "./setup";
import { EmailTemplates } from "./templates";
import { EmailLog, type LogRow } from "./log";

export const dynamic = "force-dynamic";
export const metadata = { title: `Emails | ${ADMIN_BRAND.adminTitle}` };

const EXTRA_LABELS: Record<string, string> = {
  account_login_code: "Login code",
  staff_return_request: "Return request (staff)",
  return_requested: "Return request received",
  return_approved: "Return approved",
  return_rejected: "Return declined",
  return_refunded: "Refund done",
};

export default async function EmailsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const tab = sp.tab === "templates" || sp.tab === "log" ? sp.tab : "setup";
  const status = ["sent", "failed", "skipped"].includes(sp.status || "") ? sp.status! : "";

  const [smtp, metaRows, tplRows, counts, rows] = await Promise.all([
    getSmtpSetting(),
    sql<{ value: Partial<EmailSettings> }>("SELECT value FROM settings WHERE key = 'email_settings'").catch(() => []),
    sql<{ value: Record<string, Partial<EmailTemplate>> }>("SELECT value FROM settings WHERE key = 'email_templates'").catch(() => []),
    sql<{ status: string; n: string }>(
      "SELECT status, count(*)::text AS n FROM email_log WHERE created_at > now() - interval '30 days' GROUP BY status"
    ).catch(() => []),
    tab === "log"
      ? sql<{ id: number; template: string; to_email: string; subject: string; status: string; error: string | null; created_at: Date }>(
          `SELECT id, template, to_email, subject, status, error, created_at
             FROM email_log
            ${status ? "WHERE status = $1" : ""}
            ORDER BY created_at DESC LIMIT 200`,
          status ? [status] : []
        ).catch(() => [])
      : Promise.resolve([]),
  ]);

  const meta = metaRows[0]?.value ?? {};
  const settings: EmailSettings & { hasPassword: boolean } = {
    enabled: meta.enabled ?? true,
    smtp: {
      host: smtp.host || "",
      port: smtp.port || 587,
      user: smtp.user || "",
      secure: Boolean(smtp.secure),
    },
    fromName: meta.fromName || ADMIN_BRAND.name,
    fromEmail: meta.fromEmail || smtp.user || "",
    replyTo: meta.replyTo || "",
    publicUrl: meta.publicUrl || "https://vappods.ae",
    staff: Array.isArray(meta.staff) ? meta.staff : [],
    hasPassword: Boolean(smtp.pass),
  };

  const savedTpls = tplRows[0]?.value ?? {};
  const templates = Object.fromEntries(
    (Object.keys(DEFAULT_TEMPLATES) as EmailEvent[]).map((k) => [
      k,
      { ...DEFAULT_TEMPLATES[k], ...(savedTpls[k] ?? {}) },
    ])
  ) as Record<EmailEvent, EmailTemplate>;

  const c = Object.fromEntries(counts.map((x) => [x.status, Number(x.n)])) as Record<string, number>;
  const ready = settings.enabled && !!settings.smtp.host && !!settings.fromEmail;
  const tabs = [
    { key: "setup", label: "Setup & staff", icon: Settings2 },
    { key: "templates", label: "Templates", icon: FileText },
    { key: "log", label: "Sent emails", icon: Inbox },
  ];

  const logRows: LogRow[] = rows.map((r) => ({
    id: Number(r.id),
    template: r.template,
    label:
      TEMPLATE_INFO[r.template as keyof typeof TEMPLATE_INFO]?.label ||
      EXTRA_LABELS[r.template] ||
      (String(r.template).startsWith("test:") ? "Test email" : r.template),
    to: r.to_email,
    subject: r.subject,
    status: r.status,
    error: r.error || "",
    orderNumericId: "",
    orderName: "",
    at: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  }));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active="emails" />
      </aside>
      <div className="min-w-0 space-y-5">
        <div className="vm-hero flex flex-wrap items-center gap-4 px-5 py-5">
          <span className="vm-hero-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600">
            <Mail size={22} />
          </span>
          <div className="min-w-[220px] flex-1">
            <h1 className="text-lg font-bold text-slate-800">Emails</h1>
            <p className="text-sm text-slate-500">Order emails to customers, new-order alerts to staff, templates and a log of everything sent.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
              {ready ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {ready ? "Sending is on" : "Not sending yet"}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
              30 days: {c.sent || 0} sent · {c.failed || 0} failed
            </span>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-100 bg-white p-1.5 shadow-sm">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={`/admin/emails?tab=${t.key}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${tab === t.key ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <t.icon size={16} /> {t.label}
            </Link>
          ))}
        </div>

        {tab === "setup" && <EmailSetup initial={settings} />}
        {tab === "templates" && <EmailTemplates templates={templates} info={TEMPLATE_INFO} placeholders={PLACEHOLDERS} />}
        {tab === "log" && <EmailLog rows={logRows} status={status} />}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, Download, Loader2, MailPlus, Pencil, Plus, RefreshCw, Save, Trash2, UserMinus } from "lucide-react";
import { Toggle, inputCls } from "../_components/kit";
import {
  addSubscriberAction,
  deleteCampaignAction,
  duplicateCampaignAction,
  saveCampaignAction,
  saveMarketingSettingsAction,
  syncCustomersAction,
  unsubscribeAction,
} from "./actions";
import type { CampaignFull, CampaignStats, MarketingSettings } from "./lib";

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

export const STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  scheduled: "bg-sky-50 text-sky-700",
  sending: "bg-amber-50 text-amber-700",
  paused: "bg-rose-50 text-rose-600",
  sent: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-600",
};

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return <p className={`rounded-lg px-3 py-2 text-sm ${m.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{m.text}</p>;
}

export function CampaignList({ campaigns }: { campaigns: (CampaignFull & { stats: CampaignStats })[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const create = () =>
    start(async () => {
      const r = await saveCampaignAction({ name: "New campaign", subject: "", body: "" });
      if (r.ok && r.id) router.push(`/admin/marketing/${r.id}`);
      else setMsg({ ok: false, text: r.error || "Failed." });
    });

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="flex-1 text-[15px] font-semibold text-slate-800">Campaigns</h2>
        <button
          type="button"
          onClick={create}
          disabled={pending}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} New campaign
        </button>
      </div>
      <div className="px-5 pt-3">
        <Msg m={msg} />
      </div>
      {campaigns.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-slate-400">No campaigns yet. Press “New campaign” to write your first email.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Campaign</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Sent</th>
                <th className="px-3 py-3 text-right">Opened</th>
                <th className="px-3 py-3 text-right">Clicked</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-5 py-3 text-right">Options</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link href={`/admin/marketing/${c.id}`} className="font-semibold text-slate-800 hover:text-violet-700">
                      {c.name}
                    </Link>
                    <span className="block max-w-[320px] truncate text-xs text-slate-400">{c.subject || "No subject yet"}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[c.status] || "bg-slate-100 text-slate-600"}`}>
                      {c.status}
                    </span>
                    {c.stats.queued > 0 && c.status !== "draft" && <span className="block text-[11px] text-slate-400">{c.stats.queued} waiting</span>}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-700">{c.stats.sent}</td>
                  <td className="px-3 py-3 text-right text-slate-600">
                    {c.stats.opened} <span className="text-xs text-slate-400">({pct(c.stats.opened, c.stats.sent)})</span>
                  </td>
                  <td className="px-3 py-3 text-right text-slate-600">
                    {c.stats.clicked} <span className="text-xs text-slate-400">({pct(c.stats.clicked, c.stats.sent)})</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">{when(c.finishedAt || c.scheduledAt || c.updatedAt)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <Link
                      href={`/admin/marketing/${c.id}`}
                      className="mr-1 inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                      title="Open"
                    >
                      <Pencil size={15} />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        start(async () => {
                          const r = await duplicateCampaignAction(c.id);
                          if (r.ok && r.id) router.push(`/admin/marketing/${r.id}`);
                          else setMsg({ ok: false, text: r.error || "Failed." });
                        })
                      }
                      className="mr-1 inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                      title="Duplicate"
                    >
                      <Copy size={15} />
                    </button>
                    {c.status !== "sending" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Delete “${c.name}”?`)) return;
                          start(async () => {
                            const r = await deleteCampaignAction(c.id);
                            setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
                            if (r.ok) router.refresh();
                          });
                        }}
                        className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function SubscriberTable({
  rows,
  counts,
  status,
  q,
}: {
  rows: { email: string; name: string; status: string; source: string; consentAt: string; orders: number }[];
  counts: { subscribed: number; unsubscribed: number; customers: number };
  status: string;
  q: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      if (r.ok) {
        after?.();
        router.refresh();
      }
    });

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-4">
        {[
          ["subscribed", `Subscribed (${counts.subscribed})`],
          ["unsubscribed", `Unsubscribed (${counts.unsubscribed})`],
        ].map(([k, l]) => (
          <Link
            key={k}
            href={`/admin/marketing?tab=subscribers&status=${k}`}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${status === k ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            {l}
          </Link>
        ))}
        <form action="/admin/marketing" className="ml-auto flex gap-2">
          <input type="hidden" name="tab" value="subscribers" />
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Search email or name" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-violet-400" />
        </form>
        <button
          type="button"
          onClick={() => run(syncCustomersAction)}
          disabled={pending}
          title="Customers who ticked “email me offers” in their account or at checkout"
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50"
        >
          <RefreshCw size={14} /> Add opted-in customers
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/admin/marketing/export" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          <Download size={14} /> CSV
        </a>
      </div>

      <div className="flex flex-wrap items-end gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
        <label className="min-w-[200px] flex-1 text-xs font-medium text-slate-600">
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="name@example.com" />
        </label>
        <label className="min-w-[160px] flex-1 text-xs font-medium text-slate-600">
          Name (optional)
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </label>
        <label className="flex items-center gap-2 pb-2 text-xs text-slate-600">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="h-4 w-4 accent-violet-600" />
          This person agreed to get offers
        </label>
        <button
          type="button"
          onClick={() =>
            run(
              () => addSubscriberAction(email, name, consent),
              () => {
                setEmail("");
                setName("");
                setConsent(false);
              },
            )
          }
          disabled={pending || !email}
          className="mb-0.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          <MailPlus size={15} /> Add
        </button>
      </div>
      <div className="px-5 pt-3">
        <Msg m={msg} />
      </div>

      {rows.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-slate-400">
          No subscribers here yet. People join from the footer form, the checkout tick and their account.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Email</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Joined from</th>
                <th className="px-3 py-3">Agreed on</th>
                <th className="px-3 py-3 text-right">Orders</th>
                <th className="px-5 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.email} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5 font-medium text-slate-800">{r.email}</td>
                  <td className="px-3 py-2.5 text-slate-600">{r.name || "—"}</td>
                  <td className="px-3 py-2.5 capitalize text-slate-500">{r.source || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-500">{when(r.consentAt || null)}</td>
                  <td className="px-3 py-2.5 text-right text-slate-600">{r.orders}</td>
                  <td className="px-5 py-2.5 text-right">
                    {r.status === "subscribed" && (
                      <button
                        type="button"
                        onClick={() => window.confirm(`Unsubscribe ${r.email}?`) && run(() => unsubscribeAction(r.email))}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <UserMinus size={13} /> Unsubscribe
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function MarketingSettingsForm({ initial }: { initial: MarketingSettings }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="flex max-w-2xl flex-col gap-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-[15px] font-semibold text-slate-800">Sending</h2>
        <p className="text-xs text-slate-500">Campaign emails go out through the same mail server as order emails (Settings → Emails).</p>
      </div>
      <Toggle checked={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} label={s.enabled ? "On — campaigns can be sent" : "Off — nothing is sent"} />
      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
        <Toggle
          checked={s.providerApproved}
          onChange={(v) => setS({ ...s, providerApproved: v })}
          label="Email provider approved our vape offers (anti-spam vetting done)"
        />
        <p className="mt-1.5 text-xs text-amber-800">Many email providers put promotional vaping in a vetting list. Tick this only after provider support approved.</p>
      </div>
      <label className="block max-w-xs">
        <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Most campaign emails per day</span>
        <input
          type="number"
          min={1}
          max={5000}
          value={s.dailyLimit}
          onChange={(e) => setS({ ...s, dailyLimit: parseInt(e.target.value || "0", 10) || 1 })}
          className={inputCls}
        />
        <span className="mt-1 block text-xs text-slate-400">Leaves room for order emails within your daily SMTP quota.</span>
      </label>
      <Msg m={msg} />
      <div>
        <button
          type="button"
          onClick={() =>
            start(async () => {
              const r = await saveMarketingSettingsAction(s);
              setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
              if (r.ok) router.refresh();
            })
          }
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {pending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
        </button>
      </div>
    </section>
  );
}

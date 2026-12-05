"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Eye, Loader2, RefreshCw, X } from "lucide-react";
import { resendEmailAction, viewLoggedEmailAction } from "./actions";

export interface LogRow {
  id: number;
  template: string;
  label: string;
  to: string;
  subject: string;
  status: string;
  error: string;
  orderNumericId: string;
  orderName: string;
  at: string;
}

const STATUS_STYLE: Record<string, string> = {
  sent: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-600",
  skipped: "bg-amber-50 text-amber-700",
};

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function EmailLog({ rows, status }: { rows: LogRow[]; status: string }) {
  const [view, setView] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<number | null>(null);

  const filters = [
    ["", "All"],
    ["sent", "Sent"],
    ["failed", "Failed"],
    ["skipped", "Not sent"],
  ];

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
        {filters.map(([k, l]) => (
          <Link key={k || "all"} href={`/admin/emails?tab=log${k ? `&status=${k}` : ""}`} className={`rounded-full px-3 py-1 text-sm font-semibold ${status === k ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            {l}
          </Link>
        ))}
        <span className="flex-1" />
        {msg && <span className={`rounded-lg px-3 py-1 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</span>}
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-slate-400">No emails yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">When</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">To</th>
                <th className="px-3 py-3">Order</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Options</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-5 py-3 text-slate-500">{when(r.at)}</td>
                  <td className="px-3 py-3">
                    <span className="block font-medium text-slate-800">{r.label}</span>
                    <span className="block max-w-[320px] truncate text-xs text-slate-400">{r.subject}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{r.to}</td>
                  <td className="px-3 py-3">
                    {r.orderNumericId ? (
                      <Link href={`/admin/orders/${r.orderNumericId}`} className="font-mono text-xs font-bold text-violet-700 hover:underline">
                        {r.orderName || "Order"}
                      </Link>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status] || "bg-slate-100 text-slate-600"}`}>{r.status === "skipped" ? "Not sent" : r.status}</span>
                    {r.error && (
                      <span className="mt-0.5 block max-w-[260px] truncate text-[11px] text-slate-400" title={r.error}>
                        {r.error}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        start(async () => {
                          const v = await viewLoggedEmailAction(r.id);
                          if (v.ok && v.html) setView(v.html);
                          else setMsg({ ok: false, text: v.error || "Not available." });
                        })
                      }
                      className="mr-1 inline-grid h-8 w-8 place-items-center rounded-lg text-sky-600 hover:bg-sky-50"
                      title="View email"
                      aria-label="View email"
                    >
                      <Eye size={16} />
                    </button>
                    {!r.template.startsWith("test:") && r.template !== "account_login_code" && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          setBusy(r.id);
                          start(async () => {
                            const x = await resendEmailAction(r.id);
                            setMsg({ ok: x.ok, text: (x.ok ? x.message : x.error) || "" });
                            setBusy(null);
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-50"
                      >
                        {busy === r.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Resend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setView(null)}>
          <div className="relative flex h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="text-sm font-semibold text-slate-700">Email as sent</span>
              <button type="button" onClick={() => setView(null)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <iframe title="Sent email" srcDoc={view} sandbox="allow-same-origin" className="flex-1" />
          </div>
        </div>
      )}
    </section>
  );
}

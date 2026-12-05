"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { updateReturnStatusAction } from "../actions";

const LABEL: Record<string, { text: string; tone: string }> = {
  requested: { text: "Waiting for your answer", tone: "bg-amber-100 text-amber-800" },
  approved: { text: "Approved", tone: "bg-sky-100 text-sky-800" },
  rejected: { text: "Declined", tone: "bg-slate-200 text-slate-700" },
  refunded: { text: "Refunded", tone: "bg-emerald-100 text-emerald-800" },
};

export function ReturnBox({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const l = LABEL[status] ?? LABEL.requested;
  const open = status === "requested" || status === "approved";

  const go = (to: string) => {
    if (to === "refunded" && !window.confirm("Mark as refunded? The order becomes Returned and its items go back in stock (when stock is counted).")) return;
    setBusy(to);
    start(async () => {
      const r = await updateReturnStatusAction(orderId, to);
      setMsg({ ok: r.ok, text: r.ok ? "Return status updated." : r.error || "Failed." });
      setBusy("");
      if (r.ok) router.refresh();
    });
  };

  return (
    <section className={`rounded-2xl border bg-white shadow-sm ${status === "requested" ? "border-amber-300 ring-2 ring-amber-100" : "border-slate-100"}`}>
      <h2 className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-4 text-[15px] font-semibold text-slate-800">
        <RotateCcw size={17} className="text-slate-500" /> Return / refund request
        <span className={`ml-auto rounded-md px-2 py-0.5 text-xs font-semibold ${l.tone}`}>{l.text}</span>
      </h2>
      <div className="space-y-3 px-5 py-4 text-sm">
        {open && (
          <div className="flex flex-wrap gap-2">
            {status === "requested" && (
              <button type="button" disabled={pending} onClick={() => go("approved")} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
                {busy === "approved" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Approve
              </button>
            )}
            <button type="button" disabled={pending} onClick={() => go("refunded")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {busy === "refunded" ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />} Mark refunded
            </button>
            <button type="button" disabled={pending} onClick={() => go("rejected")} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-50">
              {busy === "rejected" ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />} Decline
            </button>
          </div>
        )}
        {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</p>}
      </div>
    </section>
  );
}

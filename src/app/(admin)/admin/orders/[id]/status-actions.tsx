"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, CheckCircle2, Loader2, PackageCheck, Truck, Undo2, XCircle } from "lucide-react";
import type { OrderStatus } from "@/lib/admin/order-workflow";
import { changeOrderStatus } from "../actions";

const BUTTON: Record<OrderStatus, { label: string; icon: React.ComponentType<{ size?: number }>; style: string; confirm?: string }> = {
  new: { label: "New", icon: BadgeCheck, style: "" },
  confirmed: { label: "Confirm order", icon: CheckCircle2, style: "bg-emerald-600 text-white hover:bg-emerald-700" },
  shipped: { label: "Mark shipped", icon: Truck, style: "bg-violet-600 text-white hover:bg-violet-700" },
  delivered: { label: "Mark delivered (cash received)", icon: PackageCheck, style: "bg-emerald-600 text-white hover:bg-emerald-700" },
  returned: {
    label: "Mark returned",
    icon: Undo2,
    style: "bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50",
    confirm: "Mark this order as returned? The items go back in stock.",
  },
  cancelled: {
    label: "Cancel order",
    icon: XCircle,
    style: "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100",
    confirm: "Cancel this order? The items go back in stock. This cannot be undone.",
  },
};

export function StatusActions({ orderId, next }: { orderId: string; next: OrderStatus[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [ask, setAsk] = useState<OrderStatus | null>(null);

  function run(to: OrderStatus) {
    setAsk(null);
    setBusy(to);
    start(async () => {
      const r = await changeOrderStatus(orderId, to);
      setMsg({ ok: r.ok, text: r.ok ? r.message || "Updated." : r.error || "Failed." });
      setBusy(null);
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {next.map((s) => {
          const b = BUTTON[s];
          const Icon = b.icon;
          return (
            <button
              key={s}
              disabled={pending}
              onClick={() => (b.confirm ? setAsk(s) : run(s))}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition disabled:opacity-60 ${b.style}`}
            >
              {busy === s ? <Loader2 size={16} className="animate-spin" /> : <Icon size={16} />}
              {b.label}
            </button>
          );
        })}
      </div>
      {ask && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="flex-1">{BUTTON[ask].confirm}</span>
          <button onClick={() => run(ask)} className="rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700">Yes</button>
          <button onClick={() => setAsk(null)} className="rounded-md px-3 py-1.5 font-semibold text-amber-800 hover:bg-amber-100">No</button>
        </div>
      )}
      {msg && (
        <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>
      )}
      {next.length === 0 && <p className="text-sm text-slate-400">This order is closed — no further steps.</p>}
    </div>
  );
}

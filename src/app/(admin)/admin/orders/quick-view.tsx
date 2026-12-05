"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Printer,
  Truck,
  Undo2,
  User,
  X,
} from "lucide-react";
import type { OrderStatus } from "@/lib/admin/order-workflow";
import { STATUS_LABEL, StatusBadge, dateTime, money } from "../_components/ui";
import { changeOrderStatus, getOrderQuick, updateOrderNoteAction } from "./actions";
import { waLink } from "./wa";

type Detail = Awaited<ReturnType<typeof getOrderQuick>>;

const STEP: Record<OrderStatus, { label: string; icon: React.ComponentType<{ size?: number }>; style: string; ask?: string }> = {
  new: { label: "New", icon: CheckCircle2, style: "" },
  confirmed: { label: "Confirm order", icon: CheckCircle2, style: "bg-emerald-600 text-white hover:bg-emerald-700" },
  shipped: { label: "Mark shipped", icon: Truck, style: "bg-slate-900 text-white hover:bg-slate-700" },
  delivered: { label: "Delivered (cash received)", icon: PackageCheck, style: "bg-sky-600 text-white hover:bg-sky-700" },
  returned: { label: "Returned", icon: Undo2, style: "text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50", ask: "Mark as returned? Items go back in stock." },
  cancelled: { label: "Cancel", icon: Ban, style: "text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100", ask: "Cancel this order? Items go back in stock." },
};
const FLOW: OrderStatus[] = ["new", "confirmed", "shipped", "delivered"];

export function QuickView({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const router = useRouter();
  const [o, setO] = useState<Detail>(null);
  const [loading, setLoading] = useState(true);
  const [pending, start] = useTransition();
  const [ask, setAsk] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await getOrderQuick(orderId).catch(() => null);
    setO(r);
    if (r) setNote(r.adminNote || "");
    setLoading(false);
  }, [orderId]);

  useEffect(() => {
    let alive = true;
    getOrderQuick(orderId)
      .catch(() => null)
      .then((r) => {
        if (!alive) return;
        setO(r);
        if (r) setNote(r.adminNote || "");
        setLoading(false);
      });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [orderId, onClose]);

  function move(to: OrderStatus, force = false) {
    if (!force && STEP[to].ask) return setAsk(to);
    setAsk(null);
    start(async () => {
      const r = await changeOrderStatus(orderId, to);
      setMsg({ ok: r.ok, text: r.ok ? `Moved to ${STATUS_LABEL[to]}.` : r.error || "Failed" });
      if (r.ok) {
        await load();
        router.refresh();
      }
    });
  }

  const stepIdx = o ? FLOW.indexOf(o.status) : -1;
  const stopped = o?.status === "cancelled" || o?.status === "returned";

  return (
    <div className="fixed inset-0 z-50 print:hidden" role="dialog" aria-modal="true" aria-label="Order quick view">
      <div className="absolute inset-0 bg-slate-900/35" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[540px] flex-col bg-[#f4f6f8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-base font-bold text-emerald-800">{o ? o.name : "Order"}</span>
            {o && <StatusBadge status={o.status} />}
          </div>
          <div className="flex items-center gap-1.5">
            <Link href={`/admin/orders/print?ids=${orderId}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" title="Print slip">
              <Printer size={15} />
            </Link>
            <Link href={`/admin/orders/${orderId}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" title="Full page">
              <ExternalLink size={15} />
            </Link>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="animate-spin" size={22} />
            </div>
          ) : !o ? (
            <p className="py-12 text-center text-sm text-rose-600">Order not found.</p>
          ) : (
            <>
              {msg && (
                <p className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
                  {msg.text}
                </p>
              )}

              {!stopped && (
                <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-200 bg-white p-2">
                  {FLOW.map((s, idx) => (
                    <div
                      key={s}
                      className={`rounded-xl py-1.5 text-center text-[11px] font-semibold ${
                        idx <= stepIdx ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {STATUS_LABEL[s]}
                    </div>
                  ))}
                </div>
              )}

              {ask && (
                <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs">
                  <p className="font-semibold text-rose-800">{STEP[ask].ask}</p>
                  <div className="flex gap-2">
                    <button disabled={pending} onClick={() => move(ask, true)} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">
                      Yes, confirm
                    </button>
                    <button onClick={() => setAsk(null)} className="rounded-lg bg-white px-3 py-1.5 font-semibold text-slate-700">
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {o.next.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {o.next.map((s) => {
                    const cfg = STEP[s];
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={s}
                        disabled={pending}
                        onClick={() => move(s)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${cfg.style}`}
                      >
                        <Icon size={14} /> {cfg.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <User size={14} className="text-emerald-700" /> {o.customer}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {dateTime(o.createdAt)} · {o.phone || o.email || "No contact"}
                    </div>
                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                      <MapPin size={13} className="mt-0.5 shrink-0 text-slate-400" />
                      <span>
                        {[o.shippingAddress.address1, o.shippingAddress.city, o.shippingAddress.country].filter(Boolean).join(", ") || "—"}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {o.phone && (
                      <a href={`tel:${o.phone}`} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" title="Call">
                        <Phone size={14} />
                      </a>
                    )}
                    {waLink(o.phone, o.status === "shipped" ? "shipped" : "confirm", o) && (
                      <a
                        href={waLink(o.phone, o.status === "shipped" ? "shipped" : "confirm", o)!}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-700"
                        title="WhatsApp"
                      >
                        <MessageCircle size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="divide-y divide-slate-100">
                  {o.lines.map((l, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{l.title}</p>
                        <p className="text-xs text-slate-400">{[l.variant, l.sku].filter(Boolean).join(" · ") || "Standard"}</p>
                      </div>
                      <div className="text-right text-xs font-semibold text-slate-700">
                        {l.quantity} × {money(l.price ?? 0, o.currency)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900">
                  <span>Total (COD)</span>
                  <span>{money(o.total, o.currency)}</span>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                <div className="text-xs font-semibold text-slate-600">Internal admin note</div>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                  placeholder="Private note…"
                />
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await updateOrderNoteAction(orderId, note);
                      setMsg({ ok: r.ok, text: r.ok ? "Note saved." : r.error || "Failed" });
                    })
                  }
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save note
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, MessageCircle, Phone } from "lucide-react";
import type { OrderListItem } from "@/lib/admin/order-workflow";
import { dateTime, money } from "./_components/ui";
import { changeOrderStatus } from "./orders/actions";
import { waLink } from "./orders/wa";

export function TodoOrders({ orders }: { orders: OrderListItem[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  function confirm(id: string) {
    setBusy(id);
    setErr("");
    start(async () => {
      const r = await changeOrderStatus(id, "confirmed");
      setBusy(null);
      if (r.ok) router.refresh();
      else setErr(r.error || "Could not confirm.");
    });
  }

  if (!orders.length) return <p className="px-5 py-6 text-center text-sm text-emerald-600">All new orders are confirmed.</p>;

  return (
    <div>
      {err && <p className="mx-5 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{err}</p>}
      <ul className="list-none divide-y divide-slate-100">
        {orders.map((o) => {
          const wa = waLink(o.phone, "confirm", o);
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <Link href={`/admin/orders/${o.id}`} className="rounded-md bg-violet-50 px-2 py-0.5 font-mono text-[13px] font-bold text-violet-700 hover:bg-violet-100">
                {o.name}
              </Link>
              <div className="min-w-0 flex-1">
                {o.customerNumericId ? (
                  <Link href={`/admin/customers/${o.customerNumericId}`} className="block truncate text-sm font-semibold text-slate-800 hover:text-violet-700">
                    {o.customer}
                  </Link>
                ) : (
                  <p className="truncate text-sm font-semibold text-slate-800">{o.customer}</p>
                )}
                <p className="text-xs text-slate-400">
                  {dateTime(o.createdAt)} · {o.items} item{o.items === 1 ? "" : "s"}
                  {o.city ? ` · ${o.city}` : ""}
                </p>
              </div>
              <span className="font-bold text-emerald-600">{money(o.total, o.currency)}</span>
              {o.phone && (
                <a href={`tel:${o.phone}`} title="Call" aria-label="Call" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
                  <Phone size={15} />
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp" className="grid h-8 w-8 place-items-center rounded-lg text-emerald-500 hover:bg-emerald-50">
                  <MessageCircle size={16} />
                </a>
              )}
              <button
                disabled={pending}
                onClick={() => confirm(o.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {pending && busy === o.id ? <Loader2 className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                Confirm
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

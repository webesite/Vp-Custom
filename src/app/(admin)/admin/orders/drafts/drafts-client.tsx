"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Card, dateTime, money } from "../../_components/ui";
import { convertDraftAction, createDraftAction, deleteDraftAction } from "./actions";

type DraftRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  total: string;
  currency: string;
  status: string;
  note: string;
  createdAt: string;
};

export function DraftsClient({ initial }: { initial: DraftRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Dubai");
  const [itemTitle, setItemTitle] = useState("");
  const [price, setPrice] = useState("0");
  const [qty, setQty] = useState("1");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  function create(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    start(async () => {
      const r = await createDraftAction({
        customerName: name,
        phone,
        city,
        note,
        lines: [{ variantId: 0, title: itemTitle || "Custom item", variantTitle: "", sku: "", price: Number(price || 0), quantity: Number(qty || 1) }],
      });
      if (r.ok) {
        setName("");
        setPhone("");
        setItemTitle("");
        setPrice("0");
        setQty("1");
        setNote("");
        router.refresh();
      } else setErr(r.error || "Failed");
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card title="New draft order" className="lg:col-span-1">
        <form onSubmit={create} className="space-y-3 p-5 text-sm">
          {err && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</p>}
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (+971…)" required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <input value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} placeholder="Product / item description" required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (AED)" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" rows={2} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <button disabled={pending} type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
            <Plus size={15} /> Create draft
          </button>
        </form>
      </Card>

      <Card title={`Drafts (${initial.length})`} className="lg:col-span-2">
        <div className="divide-y divide-slate-100">
          {initial.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-400">No draft orders yet.</p>
          ) : (
            initial.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-700">{d.name}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-600">{d.status}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {d.phone || d.email || "No contact"} · {dateTime(d.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{money(d.total, d.currency)}</span>
                  {d.status === "open" && (
                    <button
                      disabled={pending}
                      onClick={() => start(async () => { const r = await convertDraftAction(d.id); if (r.ok) router.push(`/admin/orders/${r.orderId}`); })}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 size={13} /> Convert
                    </button>
                  )}
                  <button
                    disabled={pending}
                    onClick={() => start(async () => { await deleteDraftAction(d.id); router.refresh(); })}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

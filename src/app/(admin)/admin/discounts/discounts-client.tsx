"use client";

import { useState, useTransition } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { DiscountCode } from "@/lib/admin/extras";
import { Card } from "../_components/ui";
import { saveDiscountsAction } from "./actions";

export function DiscountsClient({ initial }: { initial: DiscountCode[] }) {
  const [pending, start] = useTransition();
  const [list, setList] = useState<DiscountCode[]>(initial);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percentage" | "fixed">("percentage");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("0");
  const [msg, setMsg] = useState("");

  function persist(next: DiscountCode[]) {
    setList(next);
    start(async () => {
      const r = await saveDiscountsAction(next);
      setMsg(r.ok ? "Saved." : r.error || "Failed");
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card title="Add discount code" className="lg:col-span-1">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = code.trim().toUpperCase();
            if (!clean) return;
            const numVal = Number(value || 0);
            const numMin = Math.max(0, Number(minOrder || 0));
            if (numVal <= 0 || (type === "percentage" && numVal > 100)) {
              setMsg(type === "percentage" ? "Percentage must be between 1 and 100." : "Discount amount must be greater than 0.");
              return;
            }
            if (list.some((d) => d.code === clean) && !window.confirm(`Discount code "${clean}" already exists. Replace it?`)) {
              return;
            }
            persist([...list.filter((d) => d.code !== clean), { code: clean, type, value: numVal, minOrder: numMin, active: true, note: "" }]);
            setCode("");
          }}
          className="space-y-3 p-5 text-sm"
        >
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="SAVE10" required className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono uppercase" />
          <select value={type} onChange={(e) => setType(e.target.value as "percentage" | "fixed")} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed amount (AED)</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" min="0.01" max={type === "percentage" ? "100" : undefined} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Value" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" step="0.01" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="Min order" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <button disabled={pending} type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white">
            <Plus size={14} /> Add code
          </button>
        </form>
      </Card>

      <Card title={`Active & saved codes (${list.length})`} className="lg:col-span-2">
        {msg && <p className="mx-5 mt-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">{msg}</p>}
        <div className="divide-y divide-slate-100">
          {list.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-400">No discount codes yet.</p>
          ) : (
            list.map((d) => (
              <div key={d.code} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div>
                  <span className="font-mono font-bold text-emerald-700">{d.code}</span>
                  <span className="ml-2 text-xs text-slate-600">
                    {d.type === "percentage" ? `${d.value}% off` : `AED ${d.value} off`}
                    {d.minOrder > 0 ? ` · Min AED ${d.minOrder}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => persist(list.map((x) => (x.code === d.code ? { ...x, active: !x.active } : x)))}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${d.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}
                  >
                    {d.active ? "Active" : "Paused"}
                  </button>
                  <button
                    onClick={() => {
                      if (!window.confirm(`Delete discount code "${d.code}"?`)) return;
                      persist(list.filter((x) => x.code !== d.code));
                    }}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    aria-label={`Delete ${d.code}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-right">
          <button disabled={pending} onClick={() => persist(list)} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white">
            <Save size={13} /> Sync
          </button>
        </div>
      </Card>
    </div>
  );
}

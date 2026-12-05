"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState, useTransition } from "react";
import { ChevronRight, ImageOff, Loader2, Minus, Plus, Save, Undo2, Wand2 } from "lucide-react";
import type { StockRow } from "./data";
import { quickEditVariants } from "./actions";

type Draft = { price: string; compareAt: string; stock: string };

const fmt = (n: number | null) => (n == null ? "" : String(Number(n.toFixed(2))));
/** Quantity stored for "in stock" when the store does not count stock. */
const IN_STOCK_QTY = "999";

/** Excel-style grid of product versions: price, old price and stock (or an in-stock switch). */
export function StockGrid({ rows, tracked }: { rows: StockRow[]; tracked: boolean }) {
  const router = useRouter();
  const initial = useMemo(
    () => Object.fromEntries(rows.map((r) => [r.variantId, { price: fmt(r.price), compareAt: fmt(r.compareAt), stock: String(r.stock) }])) as Record<string, Draft>,
    [rows]
  );
  const [draft, setDraft] = useState<Record<string, Draft>>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [all, setAll] = useState<Draft>({ price: "", compareAt: "", stock: "" });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(() => {
    const ids = [...new Set(rows.map((r) => r.productId))];
    return new Set(ids.length === 1 ? ids : []);
  });
  const toggleOpen = (id: string) =>
    setOpen((x) => {
      const n = new Set(x);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allOn = rows.length > 0 && rows.every((r) => sel.has(r.variantId));
  function toggleIds(ids: string[], on: boolean) {
    setSel((x) => {
      const n = new Set(x);
      for (const id of ids) if (on) n.add(id); else n.delete(id);
      return n;
    });
  }

  const changed = rows.filter((r) => {
    const d = draft[r.variantId];
    const i = initial[r.variantId];
    return d && i && (d.price !== i.price || d.compareAt !== i.compareAt || d.stock !== i.stock);
  });

  function set(id: string, k: keyof Draft, v: string) {
    setMsg(null);
    setDraft((x) => ({ ...x, [id]: { ...x[id], [k]: v } }));
  }
  function bump(id: string, by: number) {
    const cur = parseInt(draft[id]?.stock || "0", 10) || 0;
    set(id, "stock", String(Math.max(0, cur + by)));
  }
  function applyAll(patch: Partial<Draft>) {
    setMsg(null);
    setDraft((x) => {
      const n = { ...x };
      const target = sel.size ? rows.filter((r) => sel.has(r.variantId)) : rows;
      for (const r of target) n[r.variantId] = { ...n[r.variantId], ...patch };
      return n;
    });
  }

  function save() {
    const updates = changed.map((r) => {
      const d = draft[r.variantId];
      const i = initial[r.variantId];
      return {
        variantId: r.variantId,
        ...(d.price !== i.price ? { price: parseFloat(d.price) } : {}),
        ...(d.compareAt !== i.compareAt ? { compareAt: d.compareAt.trim() === "" ? null : parseFloat(d.compareAt) } : {}),
        ...(d.stock !== i.stock ? { stock: parseInt(d.stock, 10) } : {}),
      };
    });
    if (updates.some((u) => ("price" in u && !Number.isFinite(u.price)) || ("stock" in u && !Number.isFinite(u.stock)))) {
      setMsg({ ok: false, text: "Please enter numbers only." });
      return;
    }
    start(async () => {
      const r = await quickEditVariants(updates);
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      if (r.ok) router.refresh();
    });
  }

  const input = "h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-sm text-slate-900 outline-none hover:border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20";
  const cell = "border border-slate-200 px-1.5 py-1";
  const head = "border border-slate-200 bg-slate-100 px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500";

  const groups: StockRow[][] = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    if (last && last[0].productId === r.productId) last.push(r);
    else groups.push([r]);
  }
  const productImage = (g: StockRow[]) => g[0].image;
  const priceRange = (g: StockRow[]) => {
    const ps = g.map((r) => parseFloat(draft[r.variantId]?.price || "0") || 0);
    const lo = Math.min(...ps);
    const hi = Math.max(...ps);
    return lo === hi ? `AED ${lo}` : `AED ${lo}–${hi}`;
  };
  function applyTo(g: StockRow[], patch: Partial<Draft>) {
    setMsg(null);
    setDraft((x) => {
      const n = { ...x };
      for (const r of g) n[r.variantId] = { ...n[r.variantId], ...patch };
      return n;
    });
  }

  function renderRow(r: StockRow, first: React.ReactNode, status: React.ReactNode, child: boolean) {
    const d = draft[r.variantId];
    const i = initial[r.variantId];
    const stock = parseInt(d.stock || "0", 10) || 0;
    const dirty = d.price !== i.price || d.compareAt !== i.compareAt || d.stock !== i.stock;
    return (
      <tr key={r.variantId} className={dirty ? "bg-amber-50/60" : sel.has(r.variantId) ? "bg-violet-100/60" : child ? "bg-violet-50/40 hover:bg-violet-50" : "hover:bg-violet-50/40"}>
        <td className={`${cell} text-center`}>
          <input type="checkbox" aria-label="Select" checked={sel.has(r.variantId)} onChange={(e) => toggleIds([r.variantId], e.target.checked)} className="h-4 w-4 accent-violet-600" />
        </td>
        <td className={`${cell} px-2`}>{first}</td>
        <td className={`${cell} px-2`}>{status}</td>
        <td className={cell}><input inputMode="decimal" value={d.price} onChange={(e) => set(r.variantId, "price", e.target.value)} className={input} aria-label="Price" /></td>
        <td className={cell}><input inputMode="decimal" value={d.compareAt} onChange={(e) => set(r.variantId, "compareAt", e.target.value)} placeholder="—" className={input} aria-label="Old price" /></td>
        <td className={cell}>
          {tracked ? (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => bump(r.variantId, -1)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="One less"><Minus size={14} /></button>
              <input
                inputMode="numeric"
                value={d.stock}
                onChange={(e) => set(r.variantId, "stock", e.target.value.replace(/[^\d]/g, ""))}
                className={`${input} text-center font-semibold ${stock <= 0 ? "text-rose-600" : stock <= 5 ? "text-amber-600" : ""}`}
                aria-label="Stock"
              />
              <button type="button" onClick={() => bump(r.variantId, 1)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="One more"><Plus size={14} /></button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => set(r.variantId, "stock", stock > 0 ? "0" : IN_STOCK_QTY)}
              aria-pressed={stock > 0}
              className="inline-flex items-center gap-2 px-2 text-xs font-semibold"
            >
              <span className={`relative h-5 w-9 rounded-full transition ${stock > 0 ? "bg-emerald-500" : "bg-slate-300"}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${stock > 0 ? "left-[18px]" : "left-0.5"}`} />
              </span>
              <span className={stock > 0 ? "text-emerald-600" : "text-rose-600"}>{stock > 0 ? "In stock" : "Out of stock"}</span>
            </button>
          )}
        </td>
      </tr>
    );
  }

  if (!rows.length) return <p className="px-5 py-14 text-center text-sm text-slate-400">Sorry! No products found.</p>;

  return (
    <div>
      {/* Set all rows at once */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-violet-50/50 px-5 py-2.5 text-sm">
        <span className="mr-2 inline-flex overflow-hidden rounded-lg ring-1 ring-slate-200">
          <button type="button" onClick={() => setOpen(new Set(rows.map((r) => r.productId)))} className="bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Expand all</button>
          <button type="button" onClick={() => setOpen(new Set())} className="border-l border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Collapse all</button>
        </span>
        <Wand2 size={15} className="text-violet-600" />
        <span className="font-semibold text-slate-700">
          {sel.size ? (
            <>Set for <span className="rounded bg-violet-600 px-1.5 py-0.5 text-white">{sel.size} selected</span>:</>
          ) : (
            <>Set for all {rows.length} rows <span className="font-normal text-slate-400">(or tick some first)</span>:</>
          )}
        </span>
        <input value={all.price} onChange={(e) => setAll({ ...all, price: e.target.value })} onKeyDown={(e) => e.key === "Enter" && all.price && applyAll({ price: all.price })} inputMode="decimal" placeholder="Price + Enter" className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-violet-400" />
        <button type="button" disabled={!all.price} onClick={() => applyAll({ price: all.price })} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-40">Apply price</button>
        <input value={all.compareAt} onChange={(e) => setAll({ ...all, compareAt: e.target.value })} onKeyDown={(e) => e.key === "Enter" && applyAll({ compareAt: all.compareAt })} inputMode="decimal" placeholder="Old price" className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-violet-400" />
        <button type="button" onClick={() => applyAll({ compareAt: all.compareAt })} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">{all.compareAt ? "Apply old price" : "Clear old price"}</button>
        {tracked ? (
          <>
            <input value={all.stock} onChange={(e) => setAll({ ...all, stock: e.target.value.replace(/[^\d]/g, "") })} onKeyDown={(e) => e.key === "Enter" && all.stock && applyAll({ stock: all.stock })} inputMode="numeric" placeholder="Stock" className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-violet-400" />
            <button type="button" disabled={!all.stock} onClick={() => applyAll({ stock: all.stock })} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-40">Apply stock</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => applyAll({ stock: IN_STOCK_QTY })} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">{sel.size ? "In stock" : "All in stock"}</button>
            <button type="button" onClick={() => applyAll({ stock: "0" })} className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600">{sel.size ? "Out of stock" : "All out of stock"}</button>
          </>
        )}
        {sel.size > 0 && (
          <button type="button" onClick={() => setSel(new Set())} className="px-1 text-xs text-slate-500 hover:text-slate-800">Clear selection</button>
        )}
      </div>

      <div className="sticky top-[108px] z-10 flex flex-wrap items-center gap-3 border-b border-slate-100 bg-white/95 px-5 py-2.5 text-sm backdrop-blur">
        {changed.length ? (
          <>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">{changed.length} unsaved change{changed.length === 1 ? "" : "s"}</span>
            <button onClick={save} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {pending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
            </button>
            <button onClick={() => setDraft(initial)} className="inline-flex items-center gap-1.5 px-2 text-slate-500 hover:text-slate-800"><Undo2 size={14} /> Undo</button>
          </>
        ) : (
          <span className="text-xs text-slate-400">
            Click a cell to change it, then press Save.{tracked ? " Use − / + for quick stock changes." : " Use the switch to set in stock / out of stock."}
          </span>
        )}
        {msg && <span className={`ml-auto rounded-lg px-3 py-1 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</span>}
      </div>

      <div className="overflow-x-auto p-3">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${head} w-10 text-center`}>
                <input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => (allOn ? setSel(new Set()) : toggleIds(rows.map((r) => r.variantId), true))} className="h-4 w-4 accent-violet-600" />
              </th>
              <th className={head}>Product · versions</th>
              <th className={`${head} w-24`}>Status</th>
              <th className={`${head} w-32`}>Price (AED)</th>
              <th className={`${head} w-32`}>Old price</th>
              <th className={`${head} ${tracked ? "w-44" : "w-40"}`}>{tracked ? "Stock" : "In stock"}</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const first = g[0];
              const isSingle = g.length === 1 && !first.variant;
              const statusBadge = (
                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${first.status === "ACTIVE" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
                  {first.status === "ACTIVE" ? "Live" : first.status === "DRAFT" ? "Draft" : "Archived"}
                </span>
              );
              const productLink = (
                <Link href={`/admin/products/${first.productNumericId}`} className="flex items-center gap-2.5">
                  {first.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={productImage(g)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md border border-slate-100 bg-white object-contain" />
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-400"><ImageOff size={13} /></span>
                  )}
                  <span className="min-w-0">
                    <span className="block max-w-[380px] truncate font-semibold text-slate-800 hover:text-violet-700">{first.product}</span>
                    {!isSingle && <span className="block text-xs text-slate-500">{g.length} version{g.length === 1 ? "" : "s"}</span>}
                  </span>
                </Link>
              );
              if (isSingle) return renderRow(first, productLink, statusBadge, false);
              const inCount = g.filter((r) => (parseInt(draft[r.variantId]?.stock || "0", 10) || 0) > 0).length;
              const isOpen = open.has(first.productId);
              return (
                <Fragment key={first.productId}>
                  <tr
                    className={`cursor-pointer ${isOpen ? "bg-violet-50" : "bg-white hover:bg-slate-50"}`}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button,input,select,label")) return;
                      toggleOpen(first.productId);
                    }}
                  >
                    <td className={`${cell} text-center`}>
                      <input
                        type="checkbox"
                        aria-label={`Select all versions of ${first.product}`}
                        checked={g.every((r) => sel.has(r.variantId))}
                        onChange={(e) => toggleIds(g.map((r) => r.variantId), e.target.checked)}
                        className="h-4 w-4 accent-violet-600"
                      />
                    </td>
                    <td className={`${cell} px-2 py-1.5`}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleOpen(first.productId)}
                          aria-expanded={isOpen}
                          aria-label={isOpen ? "Hide versions" : "Show versions"}
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-md transition ${isOpen ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-violet-100 hover:text-violet-700"}`}
                        >
                          <ChevronRight size={16} className={`transition-transform ${isOpen ? "rotate-90" : ""}`} />
                        </button>
                        {first.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={productImage(g)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md border border-slate-100 bg-white object-contain" />
                        ) : (
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-400"><ImageOff size={13} /></span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block max-w-[380px] truncate font-semibold text-slate-800">{first.product}</span>
                          <span className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="rounded bg-violet-100 px-1.5 py-0.5 font-semibold text-violet-700">{g.length} versions</span>
                            {isOpen ? "click to hide" : "click to show"}
                            <Link href={`/admin/products/${first.productNumericId}`} className="font-medium text-violet-600 hover:underline">Edit product</Link>
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className={`${cell} px-2`}>{statusBadge}</td>
                    <td className={`${cell} px-2`} colSpan={2}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600">{priceRange(g)}</span>
                        <GroupPrice onApply={(v) => applyTo(g, { price: v })} />
                      </div>
                    </td>
                    <td className={`${cell} px-2`}>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className={`rounded px-1.5 py-0.5 font-semibold ${inCount === g.length ? "bg-emerald-50 text-emerald-700" : inCount === 0 ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"}`}>
                          {inCount}/{g.length} in stock
                        </span>
                        <button type="button" onClick={() => applyTo(g, { stock: "0" })} className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-600 hover:bg-rose-100">All out</button>
                        {!tracked && (
                          <button type="button" onClick={() => applyTo(g, { stock: IN_STOCK_QTY })} className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-100">All in</button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {isOpen && g.map((r) => renderRow(r, (
                    <div className="flex items-center gap-2 border-l-4 border-violet-300 pl-8">
                      <span className="h-px w-4 shrink-0 bg-violet-300" />
                      {r.image && r.image !== productImage(g) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.image} alt="" loading="lazy" className="h-7 w-7 shrink-0 rounded border border-slate-100 bg-white object-contain" />
                      ) : null}
                      <span className="max-w-[340px] truncate text-slate-700">{r.variant || "Default"}</span>
                    </div>
                  ), null, true))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** "Price for all versions of this product" input in a product header row. */
function GroupPrice({ onApply }: { onApply: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div className="flex items-center gap-1.5">
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && v && onApply(v)}
        inputMode="decimal"
        placeholder="Price for all"
        className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-xs outline-none focus:border-violet-400"
      />
      <button type="button" disabled={!v} onClick={() => onApply(v)} className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-40">Apply</button>
    </div>
  );
}

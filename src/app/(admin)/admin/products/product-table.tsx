"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Archive, Copy, Eye, EyeOff, ImageOff, LayoutGrid, Layers, List, Loader2, PackageCheck, PackageX, Pencil, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import type { ProductListRow } from "@/lib/admin/products-v2";
import { api } from "../_components/kit";
import { bulkSetProductStatus, quickEditVariants, setStockForProducts } from "./actions";

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-600",
  DRAFT: "bg-slate-100 text-slate-500",
  ARCHIVED: "bg-amber-50 text-amber-600",
};
const STATUS_LABEL: Record<string, string> = { ACTIVE: "Published", DRAFT: "Draft", ARCHIVED: "Archived" };

const f2 = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
function price(r: ProductListRow) {
  if (!r.variants) return "—";
  return r.minPrice === r.maxPrice ? `AED ${f2(r.minPrice)}` : `AED ${f2(r.minPrice)} – ${f2(r.maxPrice)}`;
}
const date = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", year: "numeric" }) : "—";

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">{children}</p>
);

export function ProductTable({ rows, tracked }: { rows: ProductListRow[]; tracked: boolean }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState("10");
  // Card or list (spreadsheet-like) view; remembered in this browser.
  const [view, setView] = useState<"cards" | "list">("cards");
  useEffect(() => {
    try {
      if (localStorage.getItem("vm-products-view") === "list") setView("list");
    } catch {
      /* storage blocked */
    }
  }, []);
  const pickView = (v: "cards" | "list") => {
    setView(v);
    try {
      localStorage.setItem("vm-products-view", v);
    } catch {
      /* storage blocked */
    }
  };
  const flipStock = (r: ProductListRow) => {
    if (r.stock > 0) return stock([r.id], "out");
    if (!tracked) return stock([r.id], "in");
    const v = window.prompt(`In stock again: how many for each version of “${r.title}”?`, "10");
    const n = parseInt(v || "", 10);
    if (n > 0) stock([r.id], "in", n);
  };

  function stock(ids: string[], mode: "out" | "in", qty?: number) {
    start(async () => {
      const r = await setStockForProducts(ids, mode, qty);
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      if (r.ok) {
        setSel(new Set());
        router.refresh();
      }
    });
  }
  const allOn = rows.length > 0 && rows.every((r) => sel.has(r.id));

  function toggle(id: string) {
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function bulk(status: "ACTIVE" | "DRAFT" | "ARCHIVED") {
    const ids = [...sel];
    start(async () => {
      const r = await bulkSetProductStatus(ids, status);
      setMsg({ ok: r.ok, text: r.ok ? r.message || "Done." : r.error || "Failed." });
      if (r.ok) {
        setSel(new Set());
        router.refresh();
      }
    });
  }
  function remove(r: ProductListRow) {
    start(async () => {
      const res = await api({ action: "product.delete", id: r.id });
      setConfirmId(null);
      setMsg({ ok: !!res.ok, text: res.ok ? `“${r.title}” deleted.` : res.error || "Could not delete." });
      if (res.ok) router.refresh();
    });
  }

  if (!rows.length) return <p className="px-5 py-14 text-center text-sm text-slate-400">Sorry! No products match these filters.</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input
            type="checkbox"
            checked={allOn}
            onChange={() => setSel(allOn ? new Set() : new Set(rows.map((r) => r.id)))}
            className="h-4 w-4 rounded border-slate-300 accent-violet-600"
          />
          Select all
        </label>
        {sel.size > 0 && (
          <>
            <span className="ml-2 rounded-md bg-violet-50 px-2 py-0.5 font-semibold text-violet-700">{sel.size} selected</span>
            <button disabled={pending} onClick={() => bulk("ACTIVE")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"><Eye size={14} /> Publish</button>
            <button disabled={pending} onClick={() => bulk("DRAFT")} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50"><EyeOff size={14} /> Draft</button>
            <button disabled={pending} onClick={() => bulk("ARCHIVED")} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"><Archive size={14} /> Archive</button>
            <button disabled={pending} onClick={() => stock([...sel], "out")} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-50"><PackageX size={14} /> Out of stock</button>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 py-1 pl-1 pr-1.5">
              <button disabled={pending} onClick={() => stock([...sel], "in", parseInt(restockQty, 10) || 10)} className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"><PackageCheck size={14} /> In stock</button>
{tracked && (
              <>
                            <input value={restockQty} onChange={(e) => setRestockQty(e.target.value.replace(/[^\d]/g, "").slice(0, 6))} inputMode="numeric" aria-label="Quantity for each sold-out version" title="Quantity for each sold-out version" className="h-7 w-12 rounded-md border border-emerald-200 bg-white text-center text-xs font-semibold text-emerald-700 outline-none" />
              <span className="text-[11px] text-emerald-700">each</span>
              </>
              )}
            </span>
            <button onClick={() => setSel(new Set())} className="px-2 text-slate-500 hover:text-slate-800">Clear</button>
          </>
        )}
        {pending && <Loader2 size={16} className="animate-spin text-slate-400" />}
        {msg && (
          <span className={`ml-auto inline-flex items-center gap-2 rounded-lg px-3 py-1.5 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
            {msg.text}
            <button onClick={() => setMsg(null)} aria-label="Dismiss"><X size={14} /></button>
          </span>
        )}
        <span className={`${msg ? "" : "ml-auto"} inline-flex rounded-lg bg-slate-100 p-0.5`} role="group" aria-label="View">
          <button type="button" onClick={() => pickView("cards")} aria-pressed={view === "cards"} title="Card view" className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${view === "cards" ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
            <LayoutGrid size={14} /> Cards
          </button>
          <button type="button" onClick={() => pickView("list")} aria-pressed={view === "list"} title="List view" className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${view === "list" ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
            <List size={14} /> List
          </button>
        </span>
      </div>

      {view === "list" && (
        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="w-10 border-r border-slate-200 px-3 py-2.5"></th>
                <th className="border-r border-slate-200 px-3 py-2.5">Product</th>
                <th className="border-r border-slate-200 px-3 py-2.5">Category · brand</th>
                <th className="border-r border-slate-200 px-3 py-2.5 text-right">Price</th>
                <th className="border-r border-slate-200 px-3 py-2.5">Stock</th>
                <th className="border-r border-slate-200 px-3 py-2.5">Status</th>
                <th className="border-r border-slate-200 px-3 py-2.5 text-center">Versions</th>
                <th className="border-r border-slate-200 px-3 py-2.5 text-center">Sold</th>
                <th className="border-r border-slate-200 px-3 py-2.5">Created</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const on = sel.has(r.id);
                return (
                  <tr key={r.id} className={`border-b border-slate-200 ${on ? "bg-violet-50/60" : "hover:bg-slate-50"}`}>
                    <td className="border-r border-slate-200 px-3 py-2 text-center">
                      <input type="checkbox" aria-label={`Select ${r.title}`} checked={on} onChange={() => toggle(r.id)} className="h-4 w-4 accent-violet-600" />
                    </td>
                    <td className="min-w-[280px] border-r border-slate-200 px-3 py-2">
                      <Link href={`/admin/products/${r.numericId}`} className="flex items-center gap-2.5">
                        {r.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg border border-slate-100 bg-white object-contain" />
                        ) : (
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><ImageOff size={15} /></span>
                        )}
                        <span className="line-clamp-2 max-w-[320px] font-medium text-slate-800 hover:text-violet-700">{r.title}</span>
                      </Link>
                    </td>
                    <td className="border-r border-slate-200 px-3 py-2 text-xs text-slate-500">
                      <span className="block max-w-[180px] truncate text-sky-600">{r.collections[0] || r.productType || "—"}</span>
                      {r.vendor && <span className="block truncate">{r.vendor}</span>}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 text-right font-semibold text-slate-800">{price(r)}</td>
                    <td className="border-r border-slate-200 px-3 py-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => flipStock(r)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold disabled:opacity-50 ${r.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}
                        title={r.stock > 0 ? "Click to mark out of stock" : "Click to put back in stock"}
                      >
                        <span className={`relative h-3.5 w-6 rounded-full ${r.stock > 0 ? "bg-emerald-500" : "bg-slate-300"}`}>
                          <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white ${r.stock > 0 ? "left-[12px]" : "left-0.5"}`} />
                        </span>
                        {r.stock <= 0 ? "Out" : tracked ? r.stock : "In stock"}
                      </button>
                    </td>
                    <td className="border-r border-slate-200 px-3 py-2">
                      <LiveSwitch row={r} onDone={(text, ok) => setMsg({ ok, text })} />
                    </td>
                    <td className="border-r border-slate-200 px-3 py-2 text-center text-slate-600">{r.variants}</td>
                    <td className="border-r border-slate-200 px-3 py-2 text-center text-slate-600">{r.sold}</td>
                    <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 text-xs text-slate-500">{date(r.createdAt)}</td>
                    <td className="whitespace-nowrap px-2 py-1 text-right">
                      {confirmId === r.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button onClick={() => setConfirmId(null)} className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">No</button>
                          <button disabled={pending} onClick={() => remove(r)} className="rounded-md bg-rose-600 px-2 py-1 text-xs font-semibold text-white disabled:opacity-50">Delete</button>
                        </span>
                      ) : (
                        <span className="inline-flex">
                          <Link href={`/admin/products/new?duplicate=${r.numericId}`} title="Duplicate" aria-label="Duplicate" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Copy size={15} /></Link>
                          <a href={`/products/${r.handle}`} target="_blank" rel="noreferrer" title="View in store" aria-label="View in store" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-sky-50 hover:text-sky-600"><Eye size={15} /></a>
                          <Link href={`/admin/products/${r.numericId}`} title="Edit" aria-label="Edit" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-600"><Pencil size={15} /></Link>
                          <button onClick={() => setConfirmId(r.id)} title="Delete" aria-label="Delete" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ul className={`${view === "list" ? "hidden" : "grid"} list-none grid-cols-1 gap-4 px-5 pb-5 md:grid-cols-2 2xl:grid-cols-3`}>
        {rows.map((r) => {
          const on = sel.has(r.id);
          return (
            <li
              key={r.id}
              className={`flex flex-col rounded-2xl border bg-white p-4 transition hover:shadow-sm ${on ? "border-violet-300 ring-2 ring-violet-100" : "border-slate-200"}`}
            >
              <div className="flex items-start gap-3">
                <input type="checkbox" aria-label={`Select ${r.title}`} checked={on} onChange={() => toggle(r.id)} className="mt-1 h-4 w-4 rounded border-slate-300 accent-violet-600" />
                <Link href={`/admin/products/${r.numericId}`} className="shrink-0">
                  {r.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image} alt="" loading="lazy" className="h-[76px] w-[76px] rounded-xl border border-slate-100 bg-white object-contain p-1" />
                  ) : (
                    <span className="grid h-[76px] w-[76px] place-items-center rounded-xl bg-slate-100 text-slate-400"><ImageOff size={20} /></span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${r.numericId}`} className="line-clamp-2 font-semibold leading-snug text-slate-800 hover:text-violet-700">
                    {r.title}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-slate-500">
                    {(r.collections[0] || r.productType) && (
                      <span className="max-w-[160px] truncate rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-600">{r.collections[0] || r.productType}</span>
                    )}
                    {r.vendor && <span className="inline-flex items-center gap-1"><Tag size={12} /> {r.vendor}</span>}
                    <span className="inline-flex items-center gap-1"><ShoppingBag size={12} /> {r.sold} Sold</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="col-span-2">
                  <QuickEdit row={r} tracked={tracked} onDone={(text, ok) => setMsg({ ok, text })} />
                </div>
                <div>
                  <Label>Status</Label>
                  <LiveSwitch row={r} onDone={(text, ok) => setMsg({ ok, text })} />
                </div>
                <div>
                  <Label>Created</Label>
                  <p className="text-slate-600">{date(r.createdAt)}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500"><Layers size={12} /> {r.variants} variant{r.variants === 1 ? "" : "s"}</span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => flipStock(r)}
                  aria-pressed={r.stock > 0}
                  title={r.stock > 0 ? "In stock — click to mark out of stock" : "Out of stock — click to put back in stock"}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold disabled:opacity-50 ${r.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}
                >
                  <span className={`relative h-4 w-7 rounded-full transition ${r.stock > 0 ? "bg-emerald-500" : "bg-slate-300"}`}>
                    <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition ${r.stock > 0 ? "left-[14px]" : "left-0.5"}`} />
                  </span>
                  {r.stock > 0 ? "In stock" : "Out of stock"}
                </button>
                {r.onSale && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-500">On sale</span>}
                {r.sold > 0 && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">Selling</span>}
                {tracked && r.stock > 0 && r.stock <= 5 && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">Low stock</span>}
              </div>

              <div className="mt-auto pt-4">
                <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                  {confirmId === r.id ? (
                    <>
                      <span className="mr-auto text-sm text-rose-600">Delete for ever?</span>
                      <button onClick={() => setConfirmId(null)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">No</button>
                      <button disabled={pending} onClick={() => remove(r)} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50">Yes, delete</button>
                    </>
                  ) : (
                    <>
                      <Link href={`/admin/products/new?duplicate=${r.numericId}`} title="Duplicate" aria-label="Duplicate" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Copy size={16} /></Link>
                      <a href={`/products/${r.handle}`} target="_blank" rel="noreferrer" title="View in store" aria-label="View in store" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-sky-50 hover:text-sky-600"><Eye size={16} /></a>
                      <Link href={`/admin/products/${r.numericId}`} title="Edit" aria-label="Edit" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-600"><Pencil size={16} /></Link>
                      <button onClick={() => setConfirmId(r.id)} title="Delete" aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* Price + stock: edit in place for one-version products; others go to the Stock page. */
function QuickEdit({ row, tracked, onDone }: { row: ProductListRow; tracked: boolean; onDone: (text: string, ok: boolean) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [priceVal, setPriceVal] = useState(row.single ? String(row.single.price) : "");
  const [stockVal, setStockVal] = useState(row.single ? String(row.single.stock) : "");
  const [pending, start] = useTransition();

  const view = (
    <div className="grid grid-cols-2 gap-x-4">
      <div>
        <Label>Price</Label>
        <p className="font-semibold text-slate-800">{price(row)}</p>
      </div>
      <div>
        <Label>Stock</Label>
        <p className={`font-semibold ${row.stock <= 0 ? "text-rose-600" : tracked && row.stock <= 5 ? "text-amber-600" : "text-slate-700"}`}>
          {row.stock <= 0 ? "Out of stock" : tracked ? `${row.stock} in stock` : "In stock"}
        </p>
      </div>
    </div>
  );

  if (!row.single)
    return (
      <div className="flex items-end justify-between gap-2">
        <div className="flex-1">{view}</div>
        <Link href={`/admin/stock?q=${encodeURIComponent(row.title)}`} className="whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">
          Edit {row.variants} versions
        </Link>
      </div>
    );

  if (!open)
    return (
      <div className="flex items-end justify-between gap-2">
        <div className="flex-1">{view}</div>
        <button onClick={() => setOpen(true)} className="whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">
          Quick edit
        </button>
      </div>
    );

  function save() {
    const p = parseFloat(priceVal);
    const st = parseInt(stockVal, 10);
    if (!Number.isFinite(p) || p < 0 || (tracked && (!Number.isFinite(st) || st < 0))) return onDone("Please enter a valid price and stock.", false);
    start(async () => {
      const r = await quickEditVariants([{ variantId: row.single!.variantId, price: p, ...(tracked ? { stock: st } : {}) }]);
      onDone((r.ok ? `“${row.title}” saved.` : r.error) || "", r.ok);
      if (r.ok) {
        setOpen(false);
        router.refresh();
      }
    });
  }

  const input = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
  return (
    <div className="rounded-xl bg-violet-50/60 p-2.5">
      <div className="grid grid-cols-2 gap-2">
        <label>
          <Label>Price (AED)</Label>
          <input autoFocus inputMode="decimal" value={priceVal} onChange={(e) => setPriceVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} className={input} />
        </label>
{tracked && (
        <label>
          <Label>Stock</Label>
          <input inputMode="numeric" value={stockVal} onChange={(e) => setStockVal(e.target.value.replace(/[^\d]/g, ""))} onKeyDown={(e) => e.key === "Enter" && save()} className={input} />
        </label>
        )}
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <button onClick={() => setOpen(false)} className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-white">Cancel</button>
        <button onClick={save} disabled={pending} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
          {pending && <Loader2 size={12} className="animate-spin" />} Save
        </button>
      </div>
    </div>
  );
}

/* Live / Draft switch: publish or hide one product with a click. */
function LiveSwitch({ row, onDone }: { row: ProductListRow; onDone: (text: string, ok: boolean) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (row.status === "ARCHIVED")
    return <span className={`mt-0.5 inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE.ARCHIVED}`}>Archived</span>;
  const live = row.status === "ACTIVE";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await bulkSetProductStatus([row.id], live ? "DRAFT" : "ACTIVE");
          onDone((r.ok ? `“${row.title}” is now ${live ? "hidden (draft)" : "live on the website"}.` : r.error) || "", r.ok);
          if (r.ok) router.refresh();
        })
      }
      className="mt-0.5 inline-flex items-center gap-2 text-xs font-semibold disabled:opacity-60"
      aria-pressed={live}
      title={live ? "Live — click to hide" : "Hidden — click to publish"}
    >
      <span className={`relative h-5 w-9 rounded-full transition ${live ? "bg-emerald-500" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${live ? "left-[18px]" : "left-0.5"}`} />
      </span>
      <span className={live ? "text-emerald-600" : "text-slate-500"}>{pending ? "Saving…" : live ? "Live" : "Draft"}</span>
    </button>
  );
}

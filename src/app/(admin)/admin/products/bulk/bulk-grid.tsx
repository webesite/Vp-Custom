"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Loader2, Plus, Search, X } from "lucide-react";
import {
  listBulkSpecsAction,
  saveBulkSpecsAction,
  searchBulkProductsAction,
  type BulkSpecItem,
  type PickerProduct,
} from "./actions";

/* Spreadsheet-style editor for product specs (vape.* metafields) & visual related product picker. */

const SPEC_COLS: { key: string; label: string; placeholder: string; w: string }[] = [
  { key: "battery_capacity", label: "Battery", placeholder: "1500 mAh", w: "w-32" },
  { key: "charging_type", label: "Charging", placeholder: "USB-C 2A", w: "w-32" },
  { key: "e_liquid_capacity", label: "Pod / Liquid", placeholder: "2 ml", w: "w-28" },
  { key: "coil_type", label: "Coil", placeholder: "0.6Ω / 0.8Ω Mesh", w: "w-36" },
  { key: "activation", label: "Activation", placeholder: "Auto-draw", w: "w-28" },
  { key: "nicotine_strength", label: "Nicotine", placeholder: "20 mg", w: "w-24" },
  { key: "puffs", label: "Puffs", placeholder: "10000", w: "w-24" },
  { key: "vg_pg_ratio", label: "VG / PG", placeholder: "50/50", w: "w-24" },
  { key: "flavor_family", label: "Flavour Family", placeholder: "Fruit Ice", w: "w-32" },
];

const listText = (v: string) => {
  try {
    const x = JSON.parse(v);
    return Array.isArray(x) ? x.join(", ") : v;
  } catch {
    return v;
  }
};

const valueOf = (it: BulkSpecItem, key: string) =>
  key === "related"
    ? it.related.map((r) => r.handle).join(", ")
    : key === "nicotine_options"
      ? listText(it.vape[key] || "")
      : it.vape[key] || "";

export function BulkGrid() {
  const [group, setGroup] = useState<"specs" | "related">("specs");
  const [status, setStatus] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [pageIdx, setPageIdx] = useState(0);
  const [items, setItems] = useState<BulkSpecItem[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [knownProducts, setKnownProducts] = useState<Record<string, { title: string; image?: string }>>({});
  const [pickerRow, setPickerRow] = useState<BulkSpecItem | null>(null);
  const [pickerQ, setPickerQ] = useState("");
  const [pickerList, setPickerList] = useState<PickerProduct[]>([]);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const changedCount = useMemo(() => Object.values(edits).reduce((s, e) => s + Object.keys(e).length, 0), [edits]);

  const load = useCallback(async (idx: number) => {
    setLoading(true);
    const r = await listBulkSpecsAction({ pageIdx: idx, search: query, status });
    setLoading(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error || "Could not load products." });
    const prods = r.products || [];
    setItems(prods);
    setHasNext(r.hasNext);
    setKnownProducts((prev) => {
      const next = { ...prev };
      for (const p of prods) {
        next[p.handle] = { title: p.title, image: p.featuredImage };
        for (const rel of p.related) next[rel.handle] = { title: rel.title, image: rel.image };
      }
      return next;
    });
  }, [query, status]);

  useEffect(() => {
    setPageIdx(0);
    load(0);
  }, [load]);

  useEffect(() => {
    if (!pickerRow) return;
    let alive = true;
    const t = setTimeout(async () => {
      setPickerBusy(true);
      try {
        const res = await searchBulkProductsAction(pickerQ);
        if (!alive) return;
        setPickerList(res);
        setKnownProducts((prev) => {
          const next = { ...prev };
          for (const p of res) next[p.handle] = { title: p.title, image: p.image };
          return next;
        });
      } finally {
        if (alive) setPickerBusy(false);
      }
    }, pickerQ ? 200 : 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [pickerRow, pickerQ]);

  function setCell(it: BulkSpecItem, key: string, val: string) {
    const orig = valueOf(it, key);
    setEdits((all) => {
      const row = { ...(all[it.id] || {}) };
      if (val === orig) delete row[key];
      else row[key] = val;
      return { ...all, [it.id]: row };
    });
  }

  function relatedHandlesOf(it: BulkSpecItem): string[] {
    const raw = edits[it.id]?.related ?? valueOf(it, "related");
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function toggleRelated(it: BulkSpecItem, handle: string) {
    const cur = relatedHandlesOf(it);
    const next = cur.includes(handle) ? cur.filter((h) => h !== handle) : [...cur, handle];
    setCell(it, "related", next.join(", "));
  }

  function go(delta: number) {
    if (changedCount && !confirm("You have unsaved changes on this page. Leave without saving?")) return;
    setEdits({});
    const nextIdx = Math.max(0, pageIdx + delta);
    setPageIdx(nextIdx);
    load(nextIdx);
  }

  async function saveAll() {
    const changes = Object.entries(edits)
      .filter(([, v]) => Object.keys(v).length)
      .map(([id, values]) => ({ id, title: items.find((i) => i.id === id)?.title, values }));
    if (!changes.length) return;
    setSaving(true);
    const r = await saveBulkSpecsAction(changes);
    setSaving(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error || "Save failed." });
    setMsg({ ok: true, text: `Saved ${r.updated ?? changes.length} product(s).` });
    setEdits({});
    load(pageIdx);
  }

  const cell =
    "rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20";

  return (
    <div className="pb-20">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/admin/products" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60" aria-label="Back to products">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="flex-1 text-xl font-semibold text-slate-900">Bulk editor · specs &amp; related</h1>
        {changedCount > 0 && (
          <span className="text-sm font-medium text-amber-600">
            {changedCount} unsaved change{changedCount === 1 ? "" : "s"}
          </span>
        )}
        <button
          onClick={saveAll}
          disabled={!changedCount || saving}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save changes
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
          <button
            onClick={() => setGroup("specs")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${group === "specs" ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            Specs ({SPEC_COLS.length})
          </button>
          <button
            onClick={() => setGroup("related")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${group === "related" ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            Related products
          </button>
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="ALL">All</option>
        </select>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(search.trim());
          }}
          className="relative min-w-[220px] flex-1"
        >
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, press Enter"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </form>
      </div>
      {msg && <p className={`mb-3 text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="sticky left-0 z-10 min-w-[250px] border border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold">Product</th>
              {group === "specs" ? (
                SPEC_COLS.map((c) => (
                  <th key={c.key} className="border border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold whitespace-nowrap">
                    {c.label}
                  </th>
                ))
              ) : (
                <th className="min-w-[460px] border border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold">
                  Related / Frequently bought together products
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={group === "specs" ? SPEC_COLS.length + 1 : 2} className="px-3 py-10 text-center text-slate-400">
                  <Loader2 size={18} className="mx-auto animate-spin" />
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={group === "specs" ? SPEC_COLS.length + 1 : 2} className="px-3 py-10 text-center text-slate-400">
                  No products.
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className="even:bg-slate-50/50 hover:bg-emerald-50/30">
                  <td className="sticky left-0 z-10 border border-slate-200 bg-white px-3 py-1.5">
                    <Link href={`/admin/products/${it.id.split("/").pop()}`} className="flex items-center gap-2">
                      {it.featuredImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`${it.featuredImage}?width=96`} alt="" className="h-8 w-8 rounded border border-slate-200 object-contain" />
                      ) : (
                        <span className="h-8 w-8 rounded bg-slate-100" />
                      )}
                      <span className="max-w-[210px] truncate font-medium text-slate-800 hover:text-emerald-700">{it.title}</span>
                    </Link>
                  </td>
                  {group === "specs" ? (
                    SPEC_COLS.map((c) => {
                      const orig = valueOf(it, c.key);
                      const cur = edits[it.id]?.[c.key] ?? orig;
                      const changed = edits[it.id]?.[c.key] !== undefined;
                      return (
                        <td key={c.key} className={`border border-slate-200 px-1 py-0.5 ${changed ? "bg-amber-50" : ""}`}>
                          <input
                            value={cur}
                            placeholder={c.placeholder}
                            onChange={(e) => setCell(it, c.key, e.target.value)}
                            className={`${cell} ${c.w} placeholder:text-slate-300`}
                          />
                        </td>
                      );
                    })
                  ) : (
                    <td className={`border border-slate-200 px-3 py-2 ${edits[it.id]?.related !== undefined ? "bg-amber-50" : ""}`}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {relatedHandlesOf(it).map((h) => {
                          const info = knownProducts[h];
                          return (
                            <span
                              key={h}
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 py-0.5 pl-1 pr-2 text-xs font-medium text-emerald-900"
                            >
                              {info?.image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={`${info.image}?width=64`} alt="" className="h-5 w-5 rounded-full bg-white object-contain" />
                              )}
                              <span className="max-w-[160px] truncate">{info?.title || h}</span>
                              <button
                                type="button"
                                onClick={() => toggleRelated(it, h)}
                                className="rounded-full p-0.5 text-emerald-700 hover:bg-emerald-200"
                                aria-label={`Remove ${info?.title || h}`}
                              >
                                <X size={11} />
                              </button>
                            </span>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setPickerQ("");
                            setPickerRow(it);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Plus size={12} /> Pick products
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
        <span>Page {pageIdx + 1} · 25 per page · changed cells are highlighted</span>
        <div className="flex gap-2">
          <button
            onClick={() => go(-1)}
            disabled={pageIdx === 0 || loading}
            className="rounded-lg p-1.5 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => go(1)}
            disabled={!hasNext || loading}
            className="rounded-lg p-1.5 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {pickerRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setPickerRow(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Pick related products"
        >
          <div
            className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pick related products</h3>
                <p className="text-xs text-slate-500">For: {pickerRow.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerRow(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="border-b border-slate-100 px-5 py-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={pickerQ}
                  onChange={(e) => setPickerQ(e.target.value)}
                  placeholder="Search by product name or brand..."
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {pickerBusy ? (
                <div className="flex items-center justify-center py-10 text-slate-400">
                  <Loader2 size={20} className="animate-spin" />
                </div>
              ) : pickerList.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No matching products found.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pickerList
                    .filter((p) => p.handle !== pickerRow.handle)
                    .map((p) => {
                      const selected = relatedHandlesOf(pickerRow).includes(p.handle);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleRelated(pickerRow, p.handle)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                            selected ? "bg-emerald-50" : "hover:bg-slate-50"
                          }`}
                        >
                          {p.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`${p.image}?width=96`} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-0.5" />
                          ) : (
                            <span className="h-10 w-10 shrink-0 rounded-lg bg-slate-100" />
                          )}
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{p.title}</span>
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              selected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"
                            }`}
                          >
                            {selected && <Check size={13} />}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
              <span className="text-xs font-medium text-slate-500">
                {relatedHandlesOf(pickerRow).length} selected
              </span>
              <button
                type="button"
                onClick={() => setPickerRow(null)}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

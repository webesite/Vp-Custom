"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { listBulkSpecsAction, saveBulkSpecsAction, type BulkSpecItem } from "./actions";

/* Spreadsheet-style editor for product specs (vape.* metafields) across
   many products. Loads 25 products per page and saves only the changed cells. */

const GROUPS: Record<string, { label: string; cols: { key: string; label: string; w?: string }[] }> = {
  device: {
    label: "Specs",
    cols: [
      { key: "puffs", label: "Puffs", w: "w-28" },
      { key: "nicotine_strength", label: "Nicotine", w: "w-28" },
    ],
  },
  related: { label: "Related", cols: [{ key: "related", label: "Related product handles (comma separated)", w: "w-[520px]" }] },
};

const listText = (v: string) => {
  try {
    const x = JSON.parse(v);
    return Array.isArray(x) ? x.join(", ") : v;
  } catch {
    return v;
  }
};
const valueOf = (it: BulkSpecItem, key: string) =>
  key === "related" ? it.related.map((r) => r.handle).join(", ") : key === "nicotine_options" ? listText(it.vape[key] || "") : it.vape[key] || "";

export function BulkGrid() {
  const [group, setGroup] = useState<keyof typeof GROUPS>("device");
  const [status, setStatus] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [pageIdx, setPageIdx] = useState(0);
  const [items, setItems] = useState<BulkSpecItem[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const changedCount = useMemo(() => Object.values(edits).reduce((s, e) => s + Object.keys(e).length, 0), [edits]);

  const load = useCallback(async (idx: number) => {
    setLoading(true);
    const r = await listBulkSpecsAction({ pageIdx: idx, search: query, status });
    setLoading(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error || "Could not load products." });
    setItems(r.products || []);
    setHasNext(r.hasNext);
  }, [query, status]);

  useEffect(() => {
    setPageIdx(0);
    load(0);
  }, [load]);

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

  const cols = GROUPS[group].cols;
  const cell = "rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20";

  return (
    <div className="pb-20">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/admin/products" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60" aria-label="Back to products"><ArrowLeft size={18} /></Link>
        <h1 className="flex-1 text-xl font-semibold text-slate-900">Bulk editor · specs & related</h1>
        {changedCount > 0 && <span className="text-sm font-medium text-amber-600">{changedCount} unsaved change{changedCount === 1 ? "" : "s"}</span>}
        <button onClick={saveAll} disabled={!changedCount || saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save changes
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
          {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
            <button key={g} onClick={() => setGroup(g)} className={`rounded-md px-3 py-1.5 text-sm ${group === g ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {GROUPS[g].label}
            </button>
          ))}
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
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products, press Enter" className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
        </form>
      </div>
      {msg && <p className={`mb-3 text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="sticky left-0 z-10 min-w-[260px] border border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold">Product</th>
              {cols.map((c) => <th key={c.key} className="border border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold">{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={cols.length + 1} className="px-3 py-10 text-center text-slate-400"><Loader2 size={18} className="mx-auto animate-spin" /></td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={cols.length + 1} className="px-3 py-10 text-center text-slate-400">No products.</td></tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className="even:bg-slate-50/50 hover:bg-violet-50/40">
                  <td className="sticky left-0 z-10 border border-slate-200 bg-white px-3 py-1.5">
                    <Link href={`/admin/products/${it.id.split("/").pop()}`} className="flex items-center gap-2">
                      {it.featuredImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.featuredImage} alt="" className="h-8 w-8 rounded border border-slate-200 object-cover" />
                      ) : <span className="h-8 w-8 rounded bg-slate-100" />}
                      <span className="max-w-[210px] truncate text-slate-800 hover:text-emerald-700">{it.title}</span>
                    </Link>
                  </td>
                  {cols.map((c) => {
                    const orig = valueOf(it, c.key);
                    const cur = edits[it.id]?.[c.key] ?? orig;
                    const changed = edits[it.id]?.[c.key] !== undefined;
                    return (
                      <td key={c.key} className={`border border-slate-200 px-1 py-0.5 ${changed ? "bg-amber-50" : ""}`}>
                        <input
                          value={cur}
                          onChange={(e) => {
                            const v = e.target.value;
                            setEdits((all) => {
                              const row = { ...(all[it.id] || {}) };
                              if (v === orig) delete row[c.key];
                              else row[c.key] = v;
                              return { ...all, [it.id]: row };
                            });
                          }}
                          className={`${cell} ${c.w || "w-32"}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
        <span>Page {pageIdx + 1} · 25 per page · changed cells are highlighted</span>
        <div className="flex gap-2">
          <button onClick={() => go(-1)} disabled={pageIdx === 0 || loading} className="rounded-lg p-1.5 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button>
          <button onClick={() => go(1)} disabled={!hasNext || loading} className="rounded-lg p-1.5 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}

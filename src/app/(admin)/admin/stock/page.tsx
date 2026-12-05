import Link from "next/link";
import { AlertTriangle, Boxes, PackageX, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { collectionOptions } from "@/lib/admin/products-v2";
import { isInventoryTracked, listStock, vendorOptions, type StockFilter2 } from "./data";
import { StockGrid } from "./stock-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: `Stock | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 50;

export default async function StockPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 100);
  const filter = (["out", "low"].includes(sp.filter || "") ? sp.filter : "") as StockFilter2;
  const status = (sp.status === "ACTIVE" || sp.status === "DRAFT" ? sp.status : filter ? "ACTIVE" : "") as "" | "ACTIVE" | "DRAFT";
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const collection = (sp.collection || "").slice(0, 120);
  const vendor = (sp.vendor || "").slice(0, 120);
  const [{ rows, total, liveCounts }, tracked, cols, brands] = await Promise.all([
    listStock({ q, filter, status, collection, vendor, page, perPage: PER_PAGE }),
    isInventoryTracked(),
    collectionOptions(),
    vendorOptions(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { q, filter, status: sp.status || "", collection, vendor, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1)) p.set(k, String(val));
    const s = p.toString();
    return `/admin/stock${s ? `?${s}` : ""}`;
  };
  const cards = [
    { key: "", label: "All variants", n: liveCounts.all, icon: Boxes, tone: "bg-gradient-to-br from-teal-400 to-teal-600 text-white", grad: "from-teal-50", ring: "ring-violet-400", hint: "of live products" },
    { key: "low", label: "Low stock", n: liveCounts.low, icon: AlertTriangle, tone: "bg-gradient-to-br from-amber-400 to-orange-500 text-white", grad: "from-amber-50", ring: "ring-amber-400", hint: "1–5 left, live" },
    { key: "out", label: "Out of stock", n: liveCounts.out, icon: PackageX, tone: "bg-gradient-to-br from-rose-400 to-rose-600 text-white", grad: "from-rose-50", ring: "ring-rose-400", hint: "0 left, live" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.key || "all"} href={href({ filter: c.key, status: "" })} className={`flex items-center gap-4 rounded-2xl border border-slate-100 bg-gradient-to-br ${c.grad} to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${filter === c.key ? `ring-2 ${c.ring}` : ""}`}>
            <span className={`grid h-11 w-11 place-items-center rounded-2xl shadow-sm ${c.tone}`}><c.icon size={19} /></span>
            <span>
              <span className="block text-2xl font-bold text-slate-900">{c.n}</span>
              <span className="block text-xs text-slate-500">{c.label} · {c.hint}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="vm-listhead px-5 py-4">
          <h1 className="text-[17px] font-semibold text-slate-800">Stock & prices</h1>
          <p className="text-xs text-slate-400">Every product version (flavour, nicotine…) in one list. Changes go live on the website right after Save.</p>
        </div>
        <form action="/admin/stock" className="grid grid-cols-1 gap-3 border-b border-dashed border-slate-200 px-5 py-4 md:grid-cols-2 xl:grid-cols-[1fr_200px_180px_150px_auto_auto]">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <div className="relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input name="q" defaultValue={q} placeholder="Search product, brand or flavour" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
          </div>
          <select name="collection" defaultValue={collection} aria-label="Category" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">All categories</option>
            {cols.map((c) => (
              <option key={c.handle} value={c.handle}>{c.title}</option>
            ))}
          </select>
          <select name="vendor" defaultValue={vendor} aria-label="Brand" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.name} value={b.name}>{b.name} ({b.count})</option>
            ))}
          </select>
          <select name="status" defaultValue={sp.status || ""} aria-label="Status" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">Live and draft</option>
            <option value="ACTIVE">Live only</option>
            <option value="DRAFT">Draft only</option>
          </select>
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-7 text-sm font-semibold text-white hover:bg-slate-700">
            <SlidersHorizontal size={16} /> Search
          </button>
          <Link href="/admin/stock" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-7 text-sm font-semibold text-white hover:bg-rose-600">
            <RotateCcw size={16} /> Reset
          </Link>
        </form>

        <StockGrid key={`${q}|${filter}|${status}|${collection}|${vendor}|${page}`} rows={rows} tracked={tracked} />

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
          <span>{total} product{total === 1 ? "" : "s"}{pages > 1 ? ` · page ${page} of ${pages}` : ""}</span>
          {pages > 1 && (
            <div className="flex gap-2">
              <Link aria-disabled={page <= 1} href={href({ page: page - 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>‹ Previous</Link>
              <Link aria-disabled={page >= pages} href={href({ page: page + 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page >= pages ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>Next ›</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

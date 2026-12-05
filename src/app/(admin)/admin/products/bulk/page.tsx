import Link from "next/link";
import { Coins, ListChecks, Search } from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { collectionOptions } from "@/lib/admin/products-v2";
import { isInventoryTracked, listStock, vendorOptions } from "../../stock/data";
import { StockGrid } from "../../stock/stock-grid";
import { BulkGrid } from "./bulk-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: `Bulk editor | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 50;

/* Bulk editor: "Price & stock" (every product version, Excel-style) or
   "Specs & related" (one row per product). */
export default async function BulkPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const tab = sp.tab === "specs" ? "specs" : "price";
  const tabs = (
    <div className="mb-4 flex flex-wrap gap-2">
      {[
        { key: "price", label: "Price & stock", icon: Coins, hint: "every version: price, old price, stock" },
        { key: "specs", label: "Specs & related", icon: ListChecks, hint: "puffs, nicotine, related products" },
      ].map((t) => (
        <Link
          key={t.key}
          href={`/admin/products/bulk?tab=${t.key}`}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 transition ${tab === t.key ? "bg-violet-600 text-white ring-violet-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}
        >
          <t.icon size={16} /> {t.label}
          <span className={`hidden text-xs font-normal sm:inline ${tab === t.key ? "text-violet-100" : "text-slate-400"}`}>· {t.hint}</span>
        </Link>
      ))}
    </div>
  );

  if (tab === "specs") {
    return (
      <>
        {tabs}
        <BulkGrid />
      </>
    );
  }

  const q = (sp.q || "").trim().slice(0, 100);
  const status = sp.status === "DRAFT" ? "DRAFT" : sp.status === "ALL" ? "" : "ACTIVE";
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const collection = (sp.collection || "").slice(0, 120);
  const vendor = (sp.vendor || "").slice(0, 120);
  const [{ rows, total }, tracked, cols, brands] = await Promise.all([
    listStock({ q, status, collection, vendor, page, perPage: PER_PAGE }),
    isInventoryTracked(),
    collectionOptions(),
    vendorOptions(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { tab: "price", q, status: sp.status || "", collection, vendor, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1)) p.set(k, String(val));
    return `/admin/products/bulk?${p.toString()}`;
  };

  return (
    <>
      {tabs}
      <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <form action="/admin/products/bulk" className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
          <input type="hidden" name="tab" value="price" />
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input name="q" defaultValue={q} placeholder="Search product, brand or flavour" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
          </div>
          <select name="collection" defaultValue={collection} aria-label="Category" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">All categories</option>
            {cols.map((c) => (
              <option key={c.handle} value={c.handle}>{c.title}</option>
            ))}
          </select>
          <select name="vendor" defaultValue={vendor} aria-label="Brand" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.name} value={b.name}>{b.name} ({b.count})</option>
            ))}
          </select>
          <select name="status" defaultValue={sp.status || "ACTIVE"} aria-label="Status" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">
            <option value="ACTIVE">Live</option>
            <option value="DRAFT">Draft</option>
            <option value="ALL">All</option>
          </select>
          <button className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700">Search</button>
        </form>
        <StockGrid key={`${q}|${status}|${collection}|${vendor}|${page}`} rows={rows} tracked={tracked} />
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
    </>
  );
}

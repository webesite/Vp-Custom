import Link from "next/link";
import { Archive, FilePen, LayoutGrid, Plus, RotateCcw, Search, SlidersHorizontal, Store, Table2 } from "lucide-react";
import { collectionOptions, listProductsV2, type ProductSort, type ProductStatusFilter, type StockFilter } from "@/lib/admin/products-v2";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { isInventoryTracked } from "../stock/data";
import { ProductTable } from "./product-table";

export const dynamic = "force-dynamic";
export const metadata = { title: `Products | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 24;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const rawStatus = String(sp.status || "").toUpperCase();
  const status = (["ACTIVE", "DRAFT", "ARCHIVED"].includes(rawStatus) ? rawStatus : "") as ProductStatusFilter;
  const stock = (["out", "low"].includes(sp.stock || "") ? sp.stock : "") as StockFilter;
  const sort = (["updated", "title", "price", "stock", "sold", "newest"].includes(sp.sort || "") ? sp.sort : "updated") as ProductSort;
  const q = (sp.q || "").slice(0, 100);
  const collection = (sp.collection || "").slice(0, 120);
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const [{ rows, total, counts }, cols, tracked] = await Promise.all([
    listProductsV2({ q, status, collection, stock, sort, page, perPage: PER_PAGE }),
    collectionOptions(),
    isInventoryTracked(),
  ]);
  const all = counts.all;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const qs = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { status, stock, sort, q, collection, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1) && !(k === "sort" && val === "updated")) p.set(k, String(val));
    const s = p.toString();
    return `/admin/products${s ? `?${s}` : ""}`;
  };
  const tabs: [ProductStatusFilter, string, number, React.ComponentType<{ size?: number }>][] = [
    ["", "All Products", all, LayoutGrid],
    ["ACTIVE", "Published", counts.ACTIVE || 0, Store],
    ["DRAFT", "Draft", counts.DRAFT || 0, FilePen],
    ["ARCHIVED", "Archived", counts.ARCHIVED || 0, Archive],
  ];
  const select = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="vm-listhead flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h1 className="text-[17px] font-semibold text-slate-800">Product List</h1>
        <div className="flex gap-2">
          <Link href="/admin/products/bulk" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
            <Table2 size={16} /> Bulk editor
          </Link>
          <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            <Plus size={16} /> Create
          </Link>
        </div>
      </div>

      <form action="/admin/products" className="border-b border-dashed border-slate-200 px-5 py-4">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search by product name, brand or handle"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 text-sm font-semibold text-white hover:bg-slate-700">
            <SlidersHorizontal size={16} /> Search
          </button>
          <Link href={status ? `/admin/products?status=${status}` : "/admin/products"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-8 text-sm font-semibold text-white hover:bg-rose-600">
            <RotateCcw size={16} /> Reset
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <select name="collection" defaultValue={collection} className={select} aria-label="Category">
            <option value="">All categories</option>
            {cols.map((c) => (
              <option key={c.handle} value={c.handle}>
                {c.title}
              </option>
            ))}
          </select>
          <select name="stock" defaultValue={stock} className={select} aria-label="Stock">
            <option value="">Any stock</option>
            {tracked && <option value="low">Low stock (1–5)</option>}
            <option value="out">Out of stock</option>
          </select>
          <select name="sort" defaultValue={sort} className={select} aria-label="Sort">
            <option value="updated">Recently updated</option>
            <option value="newest">Newest first</option>
            <option value="sold">Best selling</option>
            <option value="title">Title A–Z</option>
            <option value="price">Price low–high</option>
            {tracked && <option value="stock">Stock low–high</option>}
          </select>
        </div>
      </form>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-5">
        {tabs.map(([key, label, n, Icon]) => {
          const active = status === key;
          return (
            <Link
              key={key || "all"}
              href={qs({ status: key })}
              className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3.5 text-sm font-semibold transition ${
                active ? "border-violet-600 text-violet-700" : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon size={16} /> {label}
              <span className={`rounded-full px-2 py-0.5 text-[11px] ${active ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-500"}`}>{n}</span>
            </Link>
          );
        })}
      </div>

      <ProductTable rows={rows} tracked={tracked} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
        <span>
          {total} product{total === 1 ? "" : "s"}
          {pages > 1 ? ` · page ${page} of ${pages}` : ""}
        </span>
        {pages > 1 && (
          <div className="flex gap-1">
            <Link aria-disabled={page <= 1} href={qs({ page: page - 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>
              ‹
            </Link>
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
              .map((p, i, arr) => (
                <span key={p} className="flex gap-1">
                  {i > 0 && p - arr[i - 1] > 1 && <span className="px-1 py-1.5">…</span>}
                  <Link href={qs({ page: p })} className={`rounded-lg px-3 py-1.5 ${p === page ? "bg-slate-900 text-white" : "ring-1 ring-slate-200 hover:bg-slate-100"}`}>
                    {p}
                  </Link>
                </span>
              ))}
            <Link aria-disabled={page >= pages} href={qs({ page: page + 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page >= pages ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>
              ›
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

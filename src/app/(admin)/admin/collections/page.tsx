import Link from "next/link";
import { FilePen, LayoutGrid, RotateCcw, Search, SlidersHorizontal, Store } from "lucide-react";
import { sql } from "@/lib/db";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { STATUS_SQL } from "@/lib/admin/order-workflow";
import { NewCollectionButton } from "./new-collection";
import { CollectionRows, type CollectionRow } from "./collection-rows";

export const dynamic = "force-dynamic";
export const metadata = { title: `Categories | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 20;
type StatusTab = "" | "published" | "draft";
type MenuFilter = "" | "in" | "out";
type ProductsFilter = "" | "has" | "empty";
type SortOpt = "title" | "updated" | "products" | "sold";

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 100);
  const type = sp.type === "auto" || sp.type === "manual" ? sp.type : "";
  const status: StatusTab = sp.status === "published" || sp.status === "draft" ? sp.status : "";
  const menu: MenuFilter = sp.menu === "in" || sp.menu === "out" ? sp.menu : "";
  const productsFilter: ProductsFilter = sp.products === "has" || sp.products === "empty" ? sp.products : "";
  const sort: SortOpt = (["title", "updated", "products", "sold"].includes(sp.sort || "") ? sp.sort : "title") as SortOpt;
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const rows = await sql<{
    id: string;
    title: string;
    handle: string;
    published: boolean;
    updated_at: Date | string;
    smart: boolean;
    img: string;
    products: number;
    live: number;
    sold: number;
    in_menu: boolean;
  }>(
    `WITH sold AS (
       SELECT regexp_replace(COALESCE(li->>'productId',''), '^.*\\/', '') AS pid,
              sum(COALESCE((li->>'quantity')::int, 0)) AS qty
         FROM orders o, jsonb_array_elements(COALESCE(o.lines, '[]'::jsonb)) li
        WHERE ${STATUS_SQL} NOT IN ('cancelled','returned')
          AND COALESCE(li->>'productId','') <> ''
        GROUP BY 1
     ),
     menu_text AS (SELECT COALESCE(string_agg(items::text, ' '), '') AS t FROM menus)
     SELECT c.id::text AS id, c.title, c.handle, c.published, c.updated_at,
            false AS smart,
            COALESCE('/media/' || f.filename, '') AS img,
            count(cp.product_id)::int AS products,
            count(cp.product_id) FILTER (WHERE p.status = 'active')::int AS live,
            COALESCE(sum(sold.qty), 0)::int AS sold,
            (SELECT t FROM menu_text) LIKE '%/collections/' || c.handle || '"%' AS in_menu
       FROM collections c
       LEFT JOIN files f ON f.id = c.image_file_id
       LEFT JOIN collection_products cp ON cp.collection_id = c.id
       LEFT JOIN products p ON p.id = cp.product_id
       LEFT JOIN sold ON sold.pid = cp.product_id::text
      GROUP BY c.id, f.filename
      ORDER BY lower(c.title)`
  );

  const ql = q.toLowerCase();
  const base: Omit<CollectionRow, "index">[] = rows.map((r) => ({
    id: r.id,
    numericId: String(r.id).split("/").pop() || "",
    title: r.title,
    handle: r.handle,
    published: Boolean(r.published),
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : "",
    image: r.img || "",
    smart: Boolean(r.smart),
    products: Number(r.products || 0),
    live: Number(r.live || 0),
    sold: Number(r.sold || 0),
    inMenu: Boolean(r.in_menu),
  }));

  const matchesSearchAndSelects = (c: Omit<CollectionRow, "index">) =>
    (!ql || c.title.toLowerCase().includes(ql) || c.handle.toLowerCase().includes(ql)) &&
    (!type || (type === "auto") === c.smart) &&
    (!menu || (menu === "in" ? c.inMenu : !c.inMenu)) &&
    (!productsFilter || (productsFilter === "has" ? c.live > 0 : c.live === 0));

  const forCounts = base.filter(matchesSearchAndSelects);
  const allCount = forCounts.length;
  const publishedCount = forCounts.filter((c) => c.published).length;
  const draftCount = forCounts.filter((c) => !c.published).length;

  const filtered = forCounts.filter((c) => (!status || (status === "published" ? c.published : !c.published)));

  filtered.sort((a, b) => {
    if (sort === "updated") return (b.updatedAt || "").localeCompare(a.updatedAt || "");
    if (sort === "products") return b.products - a.products || a.title.localeCompare(b.title);
    if (sort === "sold") return b.sold - a.sold || a.title.localeCompare(b.title);
    return a.title.localeCompare(b.title);
  });

  const indexed: CollectionRow[] = filtered.map((c, i) => ({ ...c, index: i + 1 }));
  const pages = Math.max(1, Math.ceil(indexed.length / PER_PAGE));
  const list = indexed.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { q, type, status, menu, products: productsFilter, sort, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) {
      if (val && !(k === "page" && Number(val) <= 1) && !(k === "sort" && val === "title")) p.set(k, String(val));
    }
    const s = p.toString();
    return `/admin/collections${s ? `?${s}` : ""}`;
  };
  const count = indexed.length;
  const select = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
  const tabs: [StatusTab, string, number, React.ComponentType<{ size?: number }>][] = [
    ["", "All Categories", allCount, LayoutGrid],
    ["published", "Published", publishedCount, Store],
    ["draft", "Draft", draftCount, FilePen],
  ];

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="vm-listhead flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h1 className="text-[17px] font-semibold text-slate-800">Category List</h1>
          <p className="text-xs text-slate-400">Your shop categories (collections). Open one to change its image, text, SEO, FAQs or products.</p>
        </div>
        <NewCollectionButton startOpen={sp.new === "1"} />
      </div>

      <form action="/admin/collections" className="border-b border-dashed border-slate-200 px-5 py-4">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input name="q" defaultValue={q} placeholder="Search by category name or handle" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
          </div>
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 text-sm font-semibold text-white hover:bg-slate-700">
            <SlidersHorizontal size={16} /> Search
          </button>
          <Link href={status ? `/admin/collections?status=${status}` : "/admin/collections"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-8 text-sm font-semibold text-white hover:bg-rose-600">
            <RotateCcw size={16} /> Reset
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <select name="type" defaultValue={type} aria-label="Type" className={select}>
            <option value="">All types</option>
            <option value="manual">Manual</option>
            <option value="auto">Automatic (by tag)</option>
          </select>
          <select name="menu" defaultValue={menu} aria-label="Menu visibility" className={select}>
            <option value="">All menu</option>
            <option value="in">In menu</option>
            <option value="out">Not in menu</option>
          </select>
          <select name="products" defaultValue={productsFilter} aria-label="Products filter" className={select}>
            <option value="">Any products</option>
            <option value="has">Has live products</option>
            <option value="empty">Empty (0 live)</option>
          </select>
          <select name="sort" defaultValue={sort} aria-label="Sort" className={select}>
            <option value="title">Name A–Z</option>
            <option value="updated">Recently updated</option>
            <option value="products">Most products</option>
            <option value="sold">Best selling</option>
          </select>
        </div>
      </form>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-5">
        {tabs.map(([key, label, n, Icon]) => {
          const active = status === key;
          return (
            <Link
              key={key || "all"}
              href={href({ status: key })}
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

      <CollectionRows rows={list} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
        <span>{count} {count === 1 ? "category" : "categories"}</span>
        {pages > 1 && (
          <div className="flex gap-1">
            <Link aria-disabled={page <= 1} href={href({ page: page - 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>‹</Link>
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <Link key={p} href={href({ page: p })} className={`rounded-lg px-3 py-1.5 ${p === page ? "bg-slate-900 text-white" : "ring-1 ring-slate-200 hover:bg-slate-100"}`}>{p}</Link>
            ))}
            <Link aria-disabled={page >= pages} href={href({ page: page + 1 })} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page >= pages ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>›</Link>
          </div>
        )}
      </div>
    </section>
  );
}

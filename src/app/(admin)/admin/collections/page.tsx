import Link from "next/link";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { sql } from "@/lib/db";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { STATUS_SQL } from "@/lib/admin/order-workflow";
import { NewCollectionButton } from "./new-collection";
import { CollectionRows, type CollectionRow } from "./collection-rows";

export const dynamic = "force-dynamic";
export const metadata = { title: `Categories | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 20;

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 100);
  const type = sp.type === "auto" || sp.type === "manual" ? sp.type : "";
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const rows = await sql<{
    id: string;
    title: string;
    handle: string;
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
     SELECT c.id::text AS id, c.title, c.handle,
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
  const all: CollectionRow[] = rows.map((r, i) => ({
    index: i + 1,
    id: r.id,
    numericId: String(r.id).split("/").pop() || "",
    title: r.title,
    handle: r.handle,
    image: r.img || "",
    smart: Boolean(r.smart),
    products: Number(r.products || 0),
    live: Number(r.live || 0),
    sold: Number(r.sold || 0),
    inMenu: Boolean(r.in_menu),
  }));
  const filtered = all.filter(
    (c) => (!ql || c.title.toLowerCase().includes(ql) || c.handle.includes(ql)) && (!type || (type === "auto") === c.smart)
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const list = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { q, type, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1)) p.set(k, String(val));
    const s = p.toString();
    return `/admin/collections${s ? `?${s}` : ""}`;
  };
  const count = filtered.length;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="vm-listhead flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h1 className="text-[17px] font-semibold text-slate-800">Category List</h1>
          <p className="text-xs text-slate-400">Your shop categories (collections). Open one to change its image, text, SEO, FAQs or products.</p>
        </div>
        <NewCollectionButton startOpen={sp.new === "1"} />
      </div>

      <form action="/admin/collections" className="grid grid-cols-1 gap-3 border-b border-dashed border-slate-200 px-5 py-4 md:grid-cols-[1fr_190px_auto_auto]">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="Search by name" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
        </div>
        <select name="type" defaultValue={type} aria-label="Type" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500">
          <option value="">All types</option>
          <option value="manual">Manual</option>
          <option value="auto">Automatic (by tag)</option>
        </select>
        <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 text-sm font-semibold text-white hover:bg-slate-700">
          <SlidersHorizontal size={16} /> Search
        </button>
        <Link href="/admin/collections" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-8 text-sm font-semibold text-white hover:bg-rose-600">
          <RotateCcw size={16} /> Reset
        </Link>
      </form>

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

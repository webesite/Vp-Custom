import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Layers,
  PackageCheck,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Truck,
  Undo2,
} from "lucide-react";
import { ORDER_STATUSES, listOrders, type OrderSort } from "@/lib/admin/order-workflow";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { money } from "../_components/ui";
import { OrderBoard } from "./order-board";

export const dynamic = "force-dynamic";
export const metadata = { title: `Orders | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 30;
type Ico = React.ComponentType<{ size?: number; className?: string }>;

const CARDS: { key: string; label: string; hint: string; icon: Ico; tone: string; ring: string; grad: string }[] = [
  { key: "", label: "All orders", hint: "everything", icon: Layers, tone: "bg-gradient-to-br from-teal-400 to-teal-600 text-white", ring: "ring-violet-400", grad: "from-teal-50" },
  { key: "new", label: "New", hint: "call / confirm", icon: Clock, tone: "bg-gradient-to-br from-amber-400 to-orange-500 text-white", ring: "ring-amber-400", grad: "from-amber-50" },
  { key: "confirmed", label: "Confirmed", hint: "pack & ship", icon: CheckCircle2, tone: "bg-gradient-to-br from-emerald-400 to-emerald-600 text-white", ring: "ring-emerald-400", grad: "from-emerald-50" },
  { key: "shipped", label: "Shipped", hint: "cash to collect", icon: Truck, tone: "bg-gradient-to-br from-slate-400 to-slate-600 text-white", ring: "ring-slate-400", grad: "from-slate-100" },
  { key: "delivered", label: "Delivered", hint: "cash received", icon: PackageCheck, tone: "bg-gradient-to-br from-sky-400 to-blue-600 text-white", ring: "ring-sky-400", grad: "from-sky-50" },
  { key: "returned", label: "Returned", hint: "back in stock", icon: Undo2, tone: "bg-gradient-to-br from-rose-400 to-rose-600 text-white", ring: "ring-rose-400", grad: "from-rose-50" },
  { key: "cancelled", label: "Cancelled", hint: "not sent", icon: Ban, tone: "bg-gradient-to-br from-slate-300 to-slate-500 text-white", ring: "ring-slate-300", grad: "from-slate-100" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const status = sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const q = (sp.q || "").slice(0, 100);
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const day = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  const from = day(sp.from);
  const to = day(sp.to);
  const sort = (["old", "high", "low"].includes(sp.sort || "") ? sp.sort : "new") as OrderSort;
  const { orders, total, counts, amounts } = await listOrders({ status, q, from, to, sort, page, perPage: PER_PAGE });
  const all = counts.all ?? 0;
  const allAmount = Object.values(amounts).reduce((s, n) => s + n, 0);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { status, q, from, to, sort, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1) && !(k === "sort" && val === "new")) p.set(k, String(val));
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  const filtered = Boolean(q || from || to);

  return (
    <div className="space-y-5">
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 xl:grid-cols-7">
        {CARDS.map((c) => {
          const active = status === c.key;
          const n = c.key ? counts[c.key] || 0 : all;
          const a = c.key ? amounts[c.key] || 0 : allAmount;
          return (
            <Link
              key={c.key || "all"}
              href={href({ status: c.key })}
              className={`min-w-[150px] shrink-0 rounded-2xl border border-slate-100 bg-gradient-to-br ${c.grad} to-white p-3.5 shadow-sm transition sm:min-w-0 hover:-translate-y-0.5 hover:shadow-md ${
                active ? `ring-2 ${c.ring}` : ""
              } ${c.key === "new" && n > 0 && !active ? "ring-2 ring-amber-200" : ""}`}
            >
              <div className="flex items-center gap-2">
                <span className={`grid h-8 w-8 place-items-center rounded-full ${c.tone}`}>
                  <c.icon size={16} />
                </span>
                <span className="text-xs font-semibold text-slate-600">{c.label}</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{n}</p>
              <p className="truncate text-[11px] text-slate-400">
                {money(a)} · {c.hint}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <form className="border-b border-dashed border-slate-200 px-4 py-3 md:px-5 md:py-4" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          <input id="vm-order-filters" type="checkbox" className="peer hidden" defaultChecked={!!(from || to || (sort && sort !== "new"))} />
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Order #, name, phone or email"
                className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <button className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white" aria-label="Search">
              <Search size={17} />
            </button>
            <label htmlFor="vm-order-filters" className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 xl:hidden">
              <SlidersHorizontal size={16} /> Filters
            </label>
          </div>
          <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 peer-checked:grid xl:grid xl:grid-cols-[auto_auto_auto_auto_auto] xl:justify-start xl:gap-3">
            <label className="relative min-w-0" title="From date">
              <span className="mb-1 block text-[11px] font-semibold text-slate-500 xl:sr-only">From</span>
              <input type="date" name="from" defaultValue={from} className="h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500" />
            </label>
            <label className="relative min-w-0" title="To date">
              <span className="mb-1 block text-[11px] font-semibold text-slate-500 xl:sr-only">To</span>
              <input type="date" name="to" defaultValue={to} className="h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500" />
            </label>
            <select name="sort" defaultValue={sort} aria-label="Sort" className="col-span-2 h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500 xl:col-span-1 xl:self-end">
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="high">Highest amount</option>
              <option value="low">Lowest amount</option>
            </select>
            <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700 xl:self-end">
              <SlidersHorizontal size={16} /> Apply
            </button>
            <Link href={status ? `/admin/orders?status=${status}` : "/admin/orders"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-6 text-sm font-semibold text-white hover:bg-rose-600 xl:self-end">
              <RotateCcw size={16} /> Reset
            </Link>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-2.5 text-xs text-slate-500">
          <span>
            {filtered ? (
              <>
                {total} order{total === 1 ? "" : "s"} found
                {q && <> for “{q}”</>}
                {from && <> from {from}</>}
                {to && <> to {to}</>}.
              </>
            ) : (
              <>Showing {status ? `${status} orders` : "all orders"}.</>
            )}
          </span>
          <div className="flex items-center gap-2">
            <Link href="/admin/orders/drafts" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
              Draft orders
            </Link>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href={`/admin/orders/export?${new URLSearchParams(Object.entries({ status, q, from, to }).filter(([, v]) => v)).toString()}`} download className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-white hover:bg-sky-600">
              <Download size={14} /> Export CSV
            </a>
          </div>
        </div>

        <OrderBoard orders={orders} />

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
          <span>
            {total} order{total === 1 ? "" : "s"}
            {pages > 1 ? ` · page ${page} of ${pages}` : ""}
          </span>
          {pages > 1 && (
            <div className="flex gap-2">
              <Link aria-disabled={page <= 1} href={href({ page: page - 1 })} className={`rounded-lg p-1.5 ring-1 ring-slate-200 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>
                <ChevronLeft size={16} />
              </Link>
              <Link aria-disabled={page >= pages} href={href({ page: page + 1 })} className={`rounded-lg p-1.5 ring-1 ring-slate-200 ${page >= pages ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>
                <ChevronRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

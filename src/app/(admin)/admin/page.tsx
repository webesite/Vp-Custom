import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Banknote,
  Clock,
  FolderOpen,
  HandCoins,
  ImageOff,
  Package,
  PackageCheck,
  PackageX,
  ReceiptText,
  ShoppingBag,
  Truck,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { getInsights } from "@/lib/admin/insights";
import { listOrders } from "@/lib/admin/order-workflow";
import { getPeriodReport } from "@/lib/admin/reports";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { TodoOrders } from "./todo-orders";
import { StatusBadge, dateTime, money } from "./_components/ui";
import { AreaLine, Bars, Donut, StackedBars, monthLabel } from "./_components/charts";
import { PeriodPicker } from "./_components/year-select";

export const dynamic = "force-dynamic";
export const metadata = { title: `Dashboard | ${ADMIN_BRAND.adminTitle}` };

type Ico = React.ComponentType<{ size?: number; className?: string }>;

const TONES = {
  emerald: { head: "from-emerald-600 to-teal-500", soft: "from-emerald-50/70" },
  sky: { head: "from-sky-600 to-cyan-500", soft: "from-sky-50/70" },
  amber: { head: "from-amber-500 to-orange-400", soft: "from-amber-50/70" },
  rose: { head: "from-rose-500 to-pink-500", soft: "from-rose-50/70" },
  indigo: { head: "from-indigo-600 to-blue-500", soft: "from-indigo-50/70" },
  teal: { head: "from-teal-600 to-emerald-500", soft: "from-teal-50/70" },
  green: { head: "from-[#0b0b0c] to-[#27272a]", soft: "from-emerald-50/70" },
} as const;
type Tone = keyof typeof TONES;

function Panel({
  title,
  action,
  children,
  className = "",
  tone = "green",
  icon: Icon,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  tone?: Tone;
  icon?: Ico;
}) {
  const t = TONES[tone];
  return (
    <section className={`vm-panel overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b ${t.soft} to-white shadow-sm ${className}`}>
      <div className={`relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-r ${t.head} px-5 py-3.5 text-white`}>
        <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
        <h2 className="relative flex items-center gap-2.5 text-[15px] font-semibold text-white">
          {Icon && (
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 ring-1 ring-white/20">
              <Icon size={16} />
            </span>
          )}
          {title}
        </h2>
        {action && <div className="vm-panel-action relative">{action}</div>}
      </div>
      {children}
    </section>
  );
}

const ViewAll = ({ href, light = false }: { href: string; light?: boolean }) => (
  <Link
    href={href}
    className={
      light
        ? "inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold text-white ring-1 ring-white/25 hover:bg-white/25"
        : "inline-flex items-center gap-1 text-sm font-medium text-violet-600 hover:underline"
    }
  >
    View all <ArrowRight size={14} />
  </Link>
);

function Kpi({ label, value, icon: Icon, tone, href }: { label: string; value: string; icon: Ico; tone: string; href: string }) {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${tone}`}
    >
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/15" />
      <span aria-hidden className="pointer-events-none absolute -bottom-10 right-10 h-20 w-20 rounded-full bg-white/10" />
      <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30">
        <Icon size={24} />
      </span>
      <div className="relative min-w-0">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-white/85">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold tracking-tight text-white">{value}</p>
      </div>
    </Link>
  );
}

function Change({ now, before, word, vs = "last month" }: { now: number; before: number; word: string; vs?: string }) {
  if (!before && !now) return <span className="rounded-md bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-slate-500">No {word} in this period or {vs}</span>;
  const pct = before ? Math.round(((now - before) / before) * 100) : 100;
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white ${up ? "bg-emerald-500" : "bg-rose-500"}`}>
      <Icon size={12} /> {Math.abs(pct)}% {word} vs {vs}
    </span>
  );
}

function FinTile({ cls, label, value, icon: Icon, iconCls, foot }: { cls: string; label: string; value: string; icon: Ico; iconCls: string; foot: React.ReactNode }) {
  return (
    <div className={`vm-tile ${cls}`}>
      <div className="relative z-10 flex items-start justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">{label}</p>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-sm ${iconCls}`}>
          <Icon size={21} />
        </span>
      </div>
      <p className="relative z-10 mt-1 text-[28px] font-bold tracking-tight text-slate-900">{value}</p>
      <div className="relative z-10 mt-2">{foot}</div>
    </div>
  );
}

function OpTile({ value, label, href, icon: Icon, tone }: { value: number; label: string; href: string; icon: Ico; tone: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-slate-100 bg-gradient-to-br from-white to-slate-50 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm ${tone}`}>
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-bold text-slate-900">{value}</span>
        <span className="block truncate text-sm text-slate-500">{label}</span>
      </span>
      <ArrowRight size={17} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-violet-600" />
    </Link>
  );
}

const Thumb = ({ src }: { src: string }) =>
  src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 bg-white object-cover p-0.5" />
  ) : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
      <ImageOff size={16} />
    </span>
  );

const STATUS_COLORS: Record<string, string> = {
  new: "#f59e0b",
  confirmed: "#0ea5e9",
  shipped: "#14b8a6",
  delivered: "#10b981",
  returned: "#f43f5e",
  cancelled: "#94a3b8",
};
const STATUS_NAMES: Record<string, string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

function CustomerBadge({ months, year }: { months: { month: number; customers: number }[]; year: number }) {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Dubai" }));
  const m = year === now.getFullYear() ? now.getMonth() + 1 : 12;
  const cur = months.find((x) => x.month === m)?.customers ?? 0;
  const prev = months.find((x) => x.month === m - 1)?.customers ?? 0;
  const diff = cur - prev;
  const pct = prev > 0 ? Math.round((diff / prev) * 100) : cur > 0 ? 100 : 0;
  const tone = diff > 0 ? "bg-emerald-500 text-white" : diff < 0 ? "bg-rose-500 text-white" : "bg-slate-200 text-slate-600";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${tone}`} title={`${cur} new customers this month, ${prev} last month`}>
      {diff > 0 ? "▲" : diff < 0 ? "▼" : "•"} {Math.abs(pct)}% vs last month
    </span>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const year = parseInt(sp.year || "", 10) || undefined;
  const mq = parseInt(sp.month || "", 10);
  const month = mq >= 1 && mq <= 12 ? mq : null;

  const [d, todo] = await Promise.all([getInsights(year), listOrders({ status: "new", limit: 6 })]);
  const rep = await getPeriodReport(d.year, month);
  const todayUae = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dubai" });
  const monthRange = (m: number) => {
    const last = new Date(Date.UTC(d.year, m, 0)).getUTCDate();
    const mm = String(m).padStart(2, "0");
    return `/admin/orders?from=${d.year}-${mm}-01&to=${d.year}-${mm}-${last}`;
  };
  const nowUae = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const hourUae = parseInt(new Date().toLocaleString("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", hour12: false }), 10);
  const greeting = hourUae < 5 ? "Good night" : hourUae < 12 ? "Good morning" : hourUae < 17 ? "Good afternoon" : "Good evening";
  const sc = d.statusCounts || {};
  const focus = [
    { label: "to confirm", n: sc.new || 0, href: "/admin/orders?status=new", icon: Clock, tone: "bg-amber-400 text-emerald-950" },
    { label: "to ship", n: sc.confirmed || 0, href: "/admin/orders?status=confirmed", icon: Truck, tone: "bg-white text-emerald-900" },
    { label: "on the way", n: sc.shipped || 0, href: "/admin/orders?status=shipped", icon: PackageCheck, tone: "bg-white text-emerald-900" },
    { label: "out of stock", n: d.ops.outOfStock || 0, href: "/admin/stock?filter=out", icon: PackageX, tone: "bg-rose-500 text-white" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b0b0c] via-[#18181b] to-[#1f2a25] p-5 text-white shadow-sm sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-amber-300/10" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-emerald-100/90">{greeting} 👋</p>
            <h1 className="mt-0.5 text-[24px] font-bold leading-tight sm:text-[28px]">
              Welcome back, <span className="text-emerald-400">{ADMIN_BRAND.name}</span>
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-emerald-50/90">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
                <Clock size={13} /> UAE · {nowUae}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
                <Banknote size={13} /> Cash on Delivery
              </span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {focus.map((x) => (
                <Link
                  key={x.label}
                  href={x.href}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold transition hover:brightness-110 ${
                    x.n > 0 ? x.tone : "bg-white/10 text-emerald-50 ring-1 ring-white/15"
                  }`}
                >
                  <x.icon size={15} />
                  <span className="text-base font-bold tabular-nums">{x.n}</span> {x.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            <Link href="/admin/orders?status=new" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-emerald-950 shadow-sm hover:bg-amber-300">
              <ShoppingBag size={16} /> New orders
            </Link>
            <Link href="/admin/products/new" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20">
              <Package size={16} /> Add product
            </Link>
            <Link href="/admin/stock" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20">
              <PackageCheck size={16} /> Stock
            </Link>
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20">
              View store <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Today's orders" value={String(d.today.orders)} icon={ShoppingBag} tone="from-teal-500 to-emerald-600" href={`/admin/orders?from=${todayUae}&to=${todayUae}`} />
        <Kpi label="Today's revenue" value={money(d.today.revenue)} icon={Banknote} tone="from-emerald-500 to-green-600" href={`/admin/orders?from=${todayUae}&to=${todayUae}`} />
        <Kpi label="New customers today" value={String(d.today.newCustomers)} icon={UserPlus} tone="from-sky-500 to-cyan-600" href="/admin/customers" />
        <Kpi label="Pending orders" value={String(d.today.pending)} icon={Clock} tone="from-amber-400 to-orange-500" href="/admin/orders?status=new" />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b from-emerald-50/70 to-white shadow-sm">
        <div className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden bg-gradient-to-r from-[#0b0b0c] to-[#27272a] px-5 py-3.5 text-white">
          <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
          <h2 className="relative flex items-center gap-2.5 text-[15px] font-semibold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 ring-1 ring-white/20">
              <Wallet size={16} />
            </span>
            Financial Overview
          </h2>
          <div className="relative">
            <PeriodPicker year={d.year} month={month} years={d.years} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          <FinTile
            cls="vm-mint"
            label={`Total sales · ${rep.label}`}
            value={money(rep.sales)}
            icon={TrendingUp}
            iconCls="bg-emerald-500"
            foot={<Change now={rep.sales} before={rep.prev.sales} word="sales" vs={rep.prev.label} />}
          />
          <FinTile
            cls="vm-sky"
            label={`Cash collected · ${rep.label} (delivered)`}
            value={money(rep.delivered)}
            icon={HandCoins}
            iconCls="bg-sky-500"
            foot={<ViewAll href={`/admin/orders?status=delivered&from=${rep.from}&to=${rep.rows[rep.rows.length - 1]?.to || rep.to}`} />}
          />
          <FinTile
            cls="vm-lav"
            label={`Orders · ${rep.label}`}
            value={String(rep.orders)}
            icon={ReceiptText}
            iconCls="bg-teal-600"
            foot={<Change now={rep.orders} before={rep.prev.orders} word="orders" vs={rep.prev.label} />}
          />
          <FinTile
            cls="vm-peach"
            label={`To collect · ${rep.label} (confirmed + shipped)`}
            value={money(rep.toCollect)}
            icon={Wallet}
            iconCls="bg-amber-500"
            foot={<ViewAll href="/admin/orders?status=shipped" />}
          />
        </div>
        <p className="px-5 pb-4 text-center text-xs text-slate-500">
          {rep.label}: {rep.orders} orders · {rep.itemsSold} items sold · average order {money(rep.avgOrder)} · {rep.newCustomers} new customers · {rep.lostOrders} cancelled / returned ({money(rep.lostValue)}, not counted in sales)
        </p>
      </section>

      <Panel title="Operational Overview" tone="teal" icon={PackageCheck}>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
          <OpTile value={d.ops.liveProducts} label="Live products" href="/admin/products?status=active" icon={Package} tone="from-emerald-400 to-emerald-600" />
          <OpTile value={d.ops.draftProducts} label="Draft products" href="/admin/products?status=draft" icon={PackageX} tone="from-slate-400 to-slate-500" />
          <OpTile value={d.ops.collections} label="Categories" href="/admin/collections" icon={FolderOpen} tone="from-indigo-400 to-indigo-600" />
          <OpTile value={d.ops.customers} label="Customers" href="/admin/customers" icon={Users} tone="from-cyan-400 to-sky-600" />
          <OpTile value={d.ops.totalOrders} label="Total orders" href="/admin/orders" icon={ShoppingBag} tone="from-teal-400 to-teal-600" />
          <OpTile value={d.ops.delivered} label="Delivered" href="/admin/orders?status=delivered" icon={PackageCheck} tone="from-green-400 to-green-600" />
          <OpTile value={d.ops.shipped} label="Shipped" href="/admin/orders?status=shipped" icon={Truck} tone="from-sky-400 to-blue-600" />
          <OpTile value={d.ops.cancelled} label="Cancelled" href="/admin/orders?status=cancelled" icon={Ban} tone="from-rose-400 to-rose-600" />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title={`To confirm (${d.statusCounts.new || 0} new order${(d.statusCounts.new || 0) === 1 ? "" : "s"})`}
          action={<ViewAll href="/admin/orders?status=new" light />}
          className="xl:col-span-2"
          tone="amber"
          icon={Clock}
        >
          <TodoOrders orders={todo.orders} />
        </Panel>
        <Panel title="Today's to-do" tone="emerald" icon={ReceiptText}>
          <ul className="list-none space-y-2 p-4">
            {[
              { n: d.statusCounts.new || 0, label: "new orders to call / confirm", href: "/admin/orders?status=new", tone: "bg-amber-100 text-amber-700" },
              { n: d.statusCounts.confirmed || 0, label: "confirmed orders to pack & ship", href: "/admin/orders?status=confirmed", tone: "bg-emerald-100 text-emerald-700" },
              { n: d.statusCounts.shipped || 0, label: "shipped orders — collect the cash", href: "/admin/orders?status=shipped", tone: "bg-slate-200 text-slate-700" },
              { n: d.ops.outOfStock, label: "live products out of stock", href: "/admin/stock?filter=out", tone: "bg-rose-100 text-rose-700" },
              { n: d.ops.lowStock, label: "live products with only 1–5 left", href: "/admin/stock?filter=low", tone: "bg-orange-100 text-orange-700" },
            ].map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50">
                  <span className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold ${t.n ? t.tone : "bg-slate-100 text-slate-400"}`}>{t.n}</span>
                  <span className={`flex-1 text-sm ${t.n ? "font-medium text-slate-700" : "text-slate-400"}`}>{t.label}</span>
                  <ArrowRight size={15} className="text-slate-300 group-hover:text-violet-600" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Latest Orders" action={<ViewAll href="/admin/orders" light />} className="xl:col-span-2" tone="green" icon={ShoppingBag}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/70 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-3 py-3">Qty</th>
                  <th className="px-3 py-3">Time</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.recent.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold text-violet-700 hover:underline">
                        {o.name}
                      </Link>
                      {o.samePhone24h >= 3 && <AlertTriangle size={13} className="ml-1.5 inline text-rose-500" />}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{o.items}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">{dateTime(o.createdAt)}</td>
                    <td className="px-3 py-3 font-semibold text-slate-700">{o.customer}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-bold text-slate-800">{money(o.total, o.currency)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Orders by status" tone="sky" icon={Truck}>
          <div className="p-5">
            <Donut
              parts={Object.keys(STATUS_NAMES).map((k) => ({
                name: STATUS_NAMES[k],
                value: d.statusCounts[k] || 0,
                color: STATUS_COLORS[k],
                href: `/admin/orders?status=${k}`,
              }))}
            />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Best Selling Products" action={<ViewAll href="/admin/products" light />} className="xl:col-span-2" tone="amber" icon={TrendingUp}>
          {d.bestSellers.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">No sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/70 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-3 py-3">Category · sold</th>
                    <th className="px-3 py-3">Info</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {d.bestSellers.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/products/${p.numericId}`} className="flex items-center gap-3">
                          <Thumb src={p.image} />
                          <span className="line-clamp-2 max-w-[260px] text-slate-700 hover:text-violet-700">{p.title}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        {p.collection && <span className="rounded bg-sky-400 px-1.5 py-0.5 text-[11px] font-semibold text-white">{p.collection}</span>}
                        <p className="mt-1 text-slate-600">Total sold : {p.sold}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                        <p>Price : {money(p.price)}</p>
                        <p>Sales : {money(p.revenue)}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Top Categories" action={<ViewAll href="/admin/collections" light />} tone="indigo" icon={FolderOpen}>
          <ul className="list-none space-y-2 p-4">
            {d.topCollections.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/collections/${c.numericId}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 hover:bg-slate-50">
                  <Thumb src={c.image} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-800">{c.title}</span>
                    <span className="block text-xs text-slate-400">{c.products} products</span>
                  </span>
                  <span className="text-right text-sm font-semibold text-sky-500">
                    {c.sold}
                    <span className="block text-[10px] font-normal text-slate-400">sold</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title={`Customer Acquisition · ${d.year}`} className="xl:col-span-2" action={<CustomerBadge months={d.months} year={d.year} />} tone="sky" icon={UserPlus}>
          <div className="px-5 pb-4 pt-2">
            <Bars points={d.months.map((m) => ({ label: monthLabel(m.month), value: m.customers }))} color="#10b981" height={210} unit="new customers" />
          </div>
        </Panel>
        <Panel title="Low Stock" action={<ViewAll href="/admin/stock?filter=low" light />} tone="rose" icon={AlertTriangle}>
          {d.lowStock.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">Every live product has stock.</p>
          ) : (
            <ul className="list-none divide-y divide-slate-100">
              {d.lowStock.map((p) => (
                <li key={p.handle}>
                  <Link href={`/admin/products/${p.numericId}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50">
                    <Thumb src={p.image} />
                    <span className="flex-1 truncate text-sm text-slate-700">{p.title}</span>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${p.stock <= 0 ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"}`}>
                      {p.stock <= 0 ? "Out" : p.stock}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title={`Monthly Order Insight · ${d.year}`} action={<span className="text-xs text-white/80">Click a month to see its orders</span>} tone="teal" icon={ReceiptText}>
          <div className="p-5">
            <StackedBars
              data={d.months.map((m) => ({ label: monthLabel(m.month), values: [m.delivered, m.open, m.lost], href: monthRange(m.month) }))}
              series={[
                { name: "Delivered", color: "#10b981" },
                { name: "Open", color: "#f59e0b" },
                { name: "Cancelled / returned", color: "#f43f5e" },
              ]}
            />
          </div>
        </Panel>
        <Panel title={`Sales Insight · ${d.year}`} action={<span className="text-xs font-medium text-white/80">AED per month</span>} tone="sky" icon={Banknote}>
          <div className="p-5">
            <AreaLine points={d.months.map((m) => ({ label: monthLabel(m.month), value: m.sales, href: monthRange(m.month) }))} color="#0ea5e9" prefix="AED " />
          </div>
        </Panel>
      </div>
    </div>
  );
}

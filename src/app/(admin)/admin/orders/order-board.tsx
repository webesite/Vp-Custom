"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  AlertTriangle, Ban, CheckCircle2, ChevronRight, Eye, ImageOff, Loader2, MessageCircle, MoreHorizontal, PackageCheck, Phone, Printer, StickyNote, Truck, Undo2, X,
} from "lucide-react";
import type { OrderListItem, OrderStatus } from "@/lib/admin/order-workflow";
import { StatusBadge, dateTime, money } from "../_components/ui";
import { bulkChangeOrderStatus, changeOrderStatus } from "./actions";
import { waKindFor, waLink } from "./wa";
import { QuickView } from "./quick-view";
import { DeleteOrderButton } from "./delete-order";

const STEP: Record<OrderStatus, { label: string; icon: React.ComponentType<{ size?: number }>; style: string; ask?: string }> = {
  new: { label: "New", icon: CheckCircle2, style: "" },
  confirmed: { label: "Confirm", icon: CheckCircle2, style: "bg-emerald-600 text-white hover:bg-emerald-700" },
  shipped: { label: "Ship", icon: Truck, style: "bg-slate-900 text-white hover:bg-slate-700" },
  delivered: { label: "Delivered", icon: PackageCheck, style: "bg-sky-600 text-white hover:bg-sky-700" },
  returned: { label: "Returned", icon: Undo2, style: "text-rose-600 hover:bg-rose-50", ask: "Mark as returned? The items go back in stock." },
  cancelled: { label: "Cancel order", icon: Ban, style: "text-slate-600 hover:bg-slate-100", ask: "Cancel this order? The items go back in stock. This cannot be undone." },
};
const MAIN: OrderStatus[] = ["confirmed", "shipped", "delivered"];

function ago(iso: string): string {
  if (!iso) return "";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 31 ? `${d} day${d === 1 ? "" : "s"} ago` : "";
}

const num = (gid: string) => gid.split("/").pop() || "";

export function OrderBoard({ orders }: { orders: OrderListItem[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [ask, setAsk] = useState<{ ids: string[]; to: OrderStatus } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [quick, setQuick] = useState<string | null>(null);
  const allOn = orders.length > 0 && orders.every((o) => sel.has(o.id));
  // Cards or Sheet (spreadsheet-style table); the choice is remembered on this device.
  const [view, setView] = useState<"cards" | "sheet">("cards");
  useEffect(() => {
    try {
      if (localStorage.getItem("vm-orders-view") === "sheet") setView("sheet");
    } catch {}
  }, []);
  function pickView(v: "cards" | "sheet") {
    setView(v);
    try {
      localStorage.setItem("vm-orders-view", v);
    } catch {}
  }

  // Keep the list fresh (new orders) while the admin is looking and not selecting.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && sel.size === 0 && !busy && !quick) router.refresh();
    }, 60_000);
    return () => clearInterval(t);
  }, [router, sel.size, busy, quick]);

  function toggle(id: string) {
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function move(ids: string[], to: OrderStatus, force = false) {
    if (!force && STEP[to].ask) return setAsk({ ids, to });
    setAsk(null);
    setMenu(null);
    setBusy(ids.length === 1 ? `${ids[0]}:${to}` : `bulk:${to}`);
    start(async () => {
      const r = ids.length === 1 ? await changeOrderStatus(ids[0], to) : await bulkChangeOrderStatus(ids, to);
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || (r.ok ? "Updated." : "Failed.") });
      setBusy(null);
      if (r.ok) {
        setSel(new Set());
        router.refresh();
      }
    });
  }

  const selected = orders.filter((o) => sel.has(o.id));
  const printHref = `/admin/orders/print?ids=${selected.map((o) => num(o.id)).join(",")}`;

  if (!orders.length) return <p className="px-5 py-14 text-center text-sm text-slate-400">Sorry! No orders found.</p>;

  return (
    <div onClick={() => menu && setMenu(null)}>
      {/* Bulk bar */}
      <div className="sticky top-[108px] z-10 flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white/95 px-5 py-2.5 text-sm backdrop-blur">
        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(orders.map((o) => o.id)))} className="h-4 w-4 accent-violet-600" />
          Select all
        </label>
        {sel.size > 0 ? (
          <>
            <span className="ml-1 rounded-md bg-violet-50 px-2 py-0.5 font-semibold text-violet-700">{sel.size} selected</span>
            {MAIN.map((s) => {
              const b = STEP[s];
              const Icon = b.icon;
              return (
                <button key={s} disabled={pending} onClick={() => move([...sel], s)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold disabled:opacity-50 ${b.style}`}>
                  {busy === `bulk:${s}` ? <Loader2 size={14} className="animate-spin" /> : <Icon size={14} />} {b.label}
                </button>
              );
            })}
            <button disabled={pending} onClick={() => move([...sel], "cancelled")} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50">
              <Ban size={14} /> Cancel
            </button>
            <a href={printHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
              <Printer size={14} /> Print slips
            </a>
            <DeleteOrderButton
              ids={[...sel]}
              label="Delete"
              onDone={(ok, text) => {
                setMsg({ ok, text });
                if (ok) setSel(new Set());
              }}
            />
            <button onClick={() => setSel(new Set())} className="px-2 text-slate-500 hover:text-slate-800">Clear</button>
          </>
        ) : (
          <span className="text-xs text-slate-400">Tick orders to confirm, ship, deliver, cancel or print several at once.</span>
        )}
        <div className="ml-auto inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="View">
          {(["cards", "sheet"] as const).map((v) => (
            <button key={v} onClick={() => pickView(v)} className={`rounded-md px-2.5 py-1 ${view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {v === "cards" ? "Cards" : "Sheet"}
            </button>
          ))}
        </div>
        {msg && (
          <span className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
            {msg.text}
            <button onClick={() => setMsg(null)} aria-label="Dismiss"><X size={14} /></button>
          </span>
        )}
      </div>

      {ask && (
        <div className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          <AlertTriangle size={16} />
          <span className="flex-1">
            {ask.ids.length > 1 ? `${ask.ids.length} orders: ` : ""}
            {STEP[ask.to].ask}
          </span>
          <button onClick={() => move(ask.ids, ask.to, true)} className="rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700">Yes</button>
          <button onClick={() => setAsk(null)} className="rounded-md px-3 py-1.5 font-semibold hover:bg-amber-100">No</button>
        </div>
      )}

      {view === "sheet" && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-[13px]">
            <thead>
              <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="w-9 border border-slate-200 px-2 py-2"><span className="sr-only">Select</span></th>
                <th className="border border-slate-200 px-2 py-2">Order</th>
                <th className="border border-slate-200 px-2 py-2">Date</th>
                <th className="border border-slate-200 px-2 py-2">Status</th>
                <th className="border border-slate-200 px-2 py-2">Customer</th>
                <th className="border border-slate-200 px-2 py-2">Phone</th>
                <th className="border border-slate-200 px-2 py-2">City</th>
                <th className="border border-slate-200 px-2 py-2">Products</th>
                <th className="border border-slate-200 px-2 py-2 text-right">Qty</th>
                <th className="border border-slate-200 px-2 py-2 text-right">Total</th>
                <th className="border border-slate-200 px-2 py-2">Note</th>
                <th className="border border-slate-200 px-2 py-2">Next step</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const id = num(o.id);
                const on = sel.has(o.id);
                const main = o.next.find((s) => MAIN.includes(s));
                const wa = waLink(o.phone, waKindFor(o.status), o);
                return (
                  <tr
                    key={o.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button,input,label,textarea,select")) return;
                      router.push(`/admin/orders/${id}`);
                    }}
                    className={`cursor-pointer align-top ${on ? "bg-violet-50/60" : "odd:bg-white even:bg-slate-50/60 hover:bg-emerald-50/50"}`}
                  >
                    <td className={`border border-slate-200 px-2 py-2 ${o.status === "new" ? "border-l-4 border-l-amber-400" : ""}`}>
                      <input type="checkbox" aria-label={`Select ${o.name}`} checked={on} onChange={() => toggle(o.id)} className="h-4 w-4 accent-violet-600" />
                    </td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2">
                      <Link href={`/admin/orders/${id}`} className="font-mono font-bold text-violet-700 hover:underline">{o.name}</Link>
                      {o.samePhone24h >= 3 && <span title="3+ orders from this phone in 24 h" className="ml-1 text-rose-600"><AlertTriangle size={12} className="inline" /></span>}
                    </td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2 text-slate-600">{dateTime(o.createdAt)}</td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2">
                      <StatusBadge status={o.status} />
                      {o.returnStatus && <span className="ml-1 text-[11px] font-semibold text-amber-700">Return {o.returnStatus}</span>}
                    </td>
                    <td className="border border-slate-200 px-2 py-2 font-semibold text-slate-800">
                      {o.customerNumericId ? <Link href={`/admin/customers/${o.customerNumericId}`} className="hover:text-violet-700">{o.customer}</Link> : o.customer}
                    </td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2">
                      {o.phone && <a href={`tel:${o.phone}`} className="text-slate-700 hover:text-violet-700">{o.phone}</a>}
                      {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="ml-1.5 inline-block align-middle text-emerald-500"><MessageCircle size={14} /></a>}
                    </td>
                    <td className="border border-slate-200 px-2 py-2 text-slate-600">{o.city}</td>
                    <td className="max-w-[320px] border border-slate-200 px-2 py-2 text-slate-700">
                      {o.lines.map((l, i) => (
                        <div key={i} className="truncate" title={`${l.title}${l.variant ? ` · ${l.variant}` : ""}`}>
                          {l.quantity}× {l.title}{l.variant ? <span className="text-slate-400"> · {l.variant}</span> : null}
                        </div>
                      ))}
                    </td>
                    <td className="border border-slate-200 px-2 py-2 text-right tabular-nums">{o.items}</td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2 text-right font-bold tabular-nums text-emerald-700">{money(o.total, o.currency)}</td>
                    <td className="max-w-[180px] border border-slate-200 px-2 py-2 text-xs text-amber-700"><span className="line-clamp-2">{o.adminNote}</span></td>
                    <td className="whitespace-nowrap border border-slate-200 px-2 py-2">
                      <div className="flex items-center gap-1">
                        {main && (
                          <button disabled={pending} onClick={() => move([o.id], main)} className={`rounded-md px-2 py-1 text-xs font-semibold disabled:opacity-50 ${STEP[main].style}`}>
                            {busy === `${o.id}:${main}` ? <Loader2 size={12} className="animate-spin" /> : STEP[main].label}
                          </button>
                        )}
                        <button onClick={() => setQuick(o.id)} title="Quick view" aria-label="Quick view" className="grid h-7 w-7 place-items-center rounded-md text-violet-600 hover:bg-violet-50">
                          <Eye size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ul className={`list-none divide-y divide-slate-100 ${view === "sheet" ? "hidden" : ""}`}>
        {orders.map((o) => {
          const id = num(o.id);
          const on = sel.has(o.id);
          const main = o.next.find((s) => MAIN.includes(s));
          const extra = o.next.filter((s) => s !== main);
          const wa = waLink(o.phone, waKindFor(o.status), o);
          const MainIcon = main ? STEP[main].icon : null;
          return (
            <li
              key={o.id}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a,button,input,label,textarea,select")) return;
                router.push(`/admin/orders/${id}`);
              }}
              className={`cursor-pointer grid grid-cols-[auto_1fr] gap-x-3 gap-y-3 px-5 py-4 transition xl:grid-cols-[20px_minmax(150px,1fr)_minmax(170px,1.2fr)_minmax(160px,1.5fr)_115px_250px] xl:items-center ${on ? "bg-violet-50/60" : "hover:bg-slate-50"} ${o.status === "new" ? "border-l-4 border-l-amber-400" : "border-l-4 border-l-transparent"}`}>
              <input type="checkbox" aria-label={`Select ${o.name}`} checked={on} onChange={() => toggle(o.id)} className="mt-1 h-4 w-4 accent-violet-600 xl:mt-0" />

              {/* Order */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/orders/${id}`} className="rounded-md bg-violet-50 px-2 py-0.5 font-mono text-[13px] font-bold text-violet-700 hover:bg-violet-100">{o.name}</Link>
                  <StatusBadge status={o.status} />
                  {o.samePhone24h >= 3 && (
                    <span title="3+ orders from this phone in 24 h — call before shipping" className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-600">
                      <AlertTriangle size={12} /> Check
                    </span>
                  )}
                  {o.returnStatus && (
                    <span title="Customer return / refund request" className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${o.returnStatus === "requested" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                      {o.returnStatus === "requested" ? "Return requested" : `Return ${o.returnStatus}`}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {dateTime(o.createdAt)} <span suppressHydrationWarning className="text-slate-500">{ago(o.createdAt) && `· ${ago(o.createdAt)}`}</span>
                </p>
                {o.adminNote && (
                  <p className="mt-1 flex items-start gap-1 text-xs text-amber-700"><StickyNote size={12} className="mt-0.5 shrink-0" /> <span className="line-clamp-1">{o.adminNote}</span></p>
                )}
              </div>

              {/* Customer */}
              <div className="col-start-2 min-w-0 xl:col-start-auto">
                {o.customerNumericId ? (
                  <Link href={`/admin/customers/${o.customerNumericId}`} className="block truncate font-semibold text-slate-800 hover:text-violet-700">{o.customer}</Link>
                ) : (
                  <p className="truncate font-semibold text-slate-800">{o.customer}</p>
                )}
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                  {o.phone && (
                    <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1 hover:text-violet-700"><Phone size={11} /> {o.phone}</a>
                  )}
                  {o.city && <span>· {o.city}</span>}
                </p>
              </div>

              {/* Products */}
              <div className="col-start-2 flex min-w-0 items-center gap-2 xl:col-start-auto">
                <div className="flex -space-x-2">
                  {o.lines.slice(0, 3).map((l, i) =>
                    l.productNumericId ? (
                      <Link key={i} href={`/admin/products/${l.productNumericId}`} title={`${l.title}${l.variant ? ` · ${l.variant}` : ""} × ${l.quantity}`} className="relative">
                        {l.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.image} alt="" loading="lazy" className="h-10 w-10 rounded-lg border-2 border-white bg-white object-contain shadow-sm" />
                        ) : (
                          <span className="grid h-10 w-10 place-items-center rounded-lg border-2 border-white bg-slate-100 text-slate-400"><ImageOff size={14} /></span>
                        )}
                      </Link>
                    ) : (
                      <span key={i} title={l.title} className="grid h-10 w-10 place-items-center rounded-lg border-2 border-white bg-slate-100 text-slate-400"><ImageOff size={14} /></span>
                    )
                  )}
                  {o.lines.length > 3 && <span className="grid h-10 w-10 place-items-center rounded-lg border-2 border-white bg-slate-100 text-xs font-semibold text-slate-500">+{o.lines.length - 3}</span>}
                </div>
                <p className="min-w-0 text-xs text-slate-500">
                  <span className="line-clamp-2">{o.lines.map((l) => `${l.title}${l.quantity > 1 ? ` ×${l.quantity}` : ""}`).join(", ")}</span>
                </p>
              </div>

              {/* Amount */}
              <div className="col-start-2 xl:col-start-auto xl:text-right">
                <p className="font-bold text-emerald-600">{money(o.total, o.currency)}</p>
                <p className="text-xs text-slate-400">{o.items} item{o.items === 1 ? "" : "s"} · COD</p>
              </div>

              {/* Actions */}
              <div className="relative col-start-2 flex flex-wrap items-center gap-1.5 xl:col-start-auto xl:justify-end" onClick={(e) => e.stopPropagation()}>
                {main && MainIcon && (
                  <button
                    disabled={pending}
                    onClick={() => move([o.id], main)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${STEP[main].style}`}
                  >
                    {busy === `${o.id}:${main}` ? <Loader2 size={14} className="animate-spin" /> : <MainIcon size={14} />} {STEP[main].label}
                  </button>
                )}
                <button onClick={() => setQuick(o.id)} title="Quick view" aria-label="Quick view" className="grid h-8 w-8 place-items-center rounded-lg text-violet-600 hover:bg-violet-50">
                  <Eye size={17} />
                </button>
                {wa && (
                  <a href={wa} target="_blank" rel="noreferrer" title="WhatsApp the customer" aria-label="WhatsApp" className="grid h-8 w-8 place-items-center rounded-lg text-emerald-500 hover:bg-emerald-50">
                    <MessageCircle size={17} />
                  </a>
                )}
                <button onClick={() => setMenu(menu === o.id ? null : o.id)} aria-label="More actions" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
                  <MoreHorizontal size={17} />
                </button>
                <Link href={`/admin/orders/${id}`} aria-label="Open order" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-violet-700">
                  <ChevronRight size={18} />
                </Link>
                {menu === o.id && (
                  <div className="absolute right-0 top-10 z-20 w-60 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg">
                    <Link href={`/admin/orders/${id}`} className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Open order</Link>
                    <a href={`/admin/orders/print?ids=${id}`} target="_blank" rel="noreferrer" className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Print slip</a>
                    {extra.map((s) => (
                      <button key={s} onClick={() => move([o.id], s)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${s === "cancelled" || s === "returned" ? "text-rose-600 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-50"}`}>
                        {STEP[s].label}
                      </button>
                    ))}
                    <div className="my-1 h-px bg-slate-100" />
                    <DeleteOrderButton variant="menu" ids={[o.id]} onDone={(ok, text) => setMsg({ ok, text })} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {quick && <QuickView orderId={quick} onClose={() => setQuick(null)} />}
    </div>
  );
}

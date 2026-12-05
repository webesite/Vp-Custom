import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle, ArrowLeft, Banknote, Clock, CreditCard, History, ImageOff, Mail, MapPin, MessageCircle, Phone, Printer, ShoppingBag, StickyNote, User,
} from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getOrderDetail, type OrderStatus } from "@/lib/admin/order-workflow";
import { sql } from "@/lib/db";
import { TEMPLATE_INFO } from "../../emails/config";
import { STATUS_LABEL, StatusBadge, dateTime, money } from "../../_components/ui";
import { StatusActions } from "./status-actions";
import { OrderNote } from "./order-note";
import { DeleteOrderButton } from "../delete-order";
import { WA_LABEL, waKindFor, waLink, type WaKind } from "../wa";
import { ReturnBox } from "./return-box";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: `Order ${(await params).id} | ${ADMIN_BRAND.adminTitle}` };
}

type Ico = React.ComponentType<{ size?: number; className?: string }>;

function Box({ title, icon: Icon, children, className = "" }: { title: string; icon: Ico; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-100 bg-white shadow-sm ${className}`}>
      <h2 className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 text-[15px] font-semibold text-slate-800">
        <Icon size={17} className="text-slate-500" /> {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 py-1.5 text-sm">
      <dt className="text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words text-slate-800">{children || "—"}</dd>
    </div>
  );
}

const FLOW: OrderStatus[] = ["new", "confirmed", "shipped", "delivered"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await guard();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const o = await getOrderDetail(id);
  if (!o) notFound();

  const [emails, samePhoneRows, custOrdersRows] = await Promise.all([
    sql<{ id: string; template: string; to_email: string; status: string; error: string | null; created_at: Date }>(
      "SELECT id::text, template, to_email, status, error, created_at FROM email_log WHERE meta->>'orderId' = $1 OR meta->>'orderNumber' = $2 ORDER BY created_at DESC LIMIT 20",
      [o.id, o.name],
    ).catch(() => []),
    o.phone
      ? sql<{ n: string }>(
          `SELECT count(*)::text AS n FROM orders
            WHERE id <> $1 AND phone = $2
              AND created_at BETWEEN $3::timestamptz - interval '24 hours' AND $3::timestamptz + interval '24 hours'`,
          [Number(id), o.phone, o.createdAt],
        ).catch(() => [])
      : Promise.resolve([]),
    o.customerNumericId
      ? sql<{ n: string }>("SELECT count(*)::text AS n FROM orders WHERE customer_id = $1", [Number(o.customerNumericId)]).catch(() => [])
      : Promise.resolve([]),
  ]);

  const samePhone24h = Number(samePhoneRows[0]?.n || 0);
  const customerOrders = Number(custOrdersRows[0]?.n || 0);
  const wa = waLink(o.phone, waKindFor(o.status), o);
  const waKinds: WaKind[] = ["confirm", "shipped", "delivered", "plain"];
  const sa = o.shippingAddress;
  const stepIdx = FLOW.indexOf(o.status);
  const stopped = o.status === "cancelled" || o.status === "returned";
  const paid = o.status === "delivered";
  const discount = parseFloat(o.discount) || 0;

  return (
    <div className="space-y-5">
      {/* Top bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm print:hidden">
        <Link href="/admin/orders" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Back to orders">
          <ArrowLeft size={18} />
        </Link>
        <span className="rounded-lg bg-violet-50 px-2.5 py-1 font-mono text-[15px] font-bold text-violet-700">{o.name}</span>
        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${paid ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-500"}`}>{paid ? "Paid" : "Unpaid"}</span>
        <StatusBadge status={o.status} />
        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-600"><ShoppingBag size={12} /> {o.items} item{o.items === 1 ? "" : "s"}</span>
        <span className="inline-flex items-center gap-1 text-xs text-slate-400"><Clock size={12} /> {dateTime(o.createdAt)}</span>
        <span className="flex-1" />
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:brightness-95">
            <MessageCircle size={16} /> WhatsApp
          </a>
        )}
        <a href={`/admin/orders/print?ids=${id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
          <Printer size={16} /> Print slip
        </a>
      </section>

      {samePhone24h >= 3 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 print:hidden">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p><b>{samePhone24h} orders</b> from this phone number within 24 hours. Call the customer to confirm before shipping — it may be a fake order.</p>
        </div>
      )}

      {o.returnStatus && <ReturnBox orderId={o.id} status={o.returnStatus} />}

      {/* Progress */}
      <section className="rounded-2xl border border-slate-100 bg-white px-5 py-5 shadow-sm print:hidden">
        {stopped ? (
          <p className="text-center text-sm font-medium text-rose-600">This order was {STATUS_LABEL[o.status].toLowerCase()}. The items went back in stock.</p>
        ) : (
          <ol className="grid list-none grid-cols-4">
            {FLOW.map((s, i) => {
              const done = i <= stepIdx;
              return (
                <li key={s} className="relative flex flex-col items-center gap-2 text-center">
                  {i > 0 && <span className={`absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 ${i <= stepIdx ? "bg-emerald-400" : "bg-slate-200"}`} />}
                  <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}>{i + 1}</span>
                  <span className={`text-xs font-semibold ${done ? "text-emerald-700" : "text-slate-400"}`}>{STATUS_LABEL[s]}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-5 h-px bg-slate-100" />
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="flex-1">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Next step</p>
            <StatusActions orderId={o.id} next={o.next} />
          </div>
          {o.phone && (
            <div className="lg:w-[360px]">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Contact the customer</p>
              <div className="flex flex-wrap items-start gap-2">
                <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
                  <Phone size={14} /> Call
                </a>
                {(() => {
                  const main = waKindFor(o.status);
                  const href = waLink(o.phone, main, o);
                  return href ? (
                    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-sm font-semibold text-white hover:brightness-95">
                      <MessageCircle size={14} /> {WA_LABEL[main]}
                    </a>
                  ) : null;
                })()}
                <details className="group relative">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 [&::-webkit-details-marker]:hidden">
                    <MessageCircle size={14} /> More <span className="text-xs transition group-open:rotate-180">▾</span>
                  </summary>
                  <div className="absolute right-0 z-20 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:left-0 sm:right-auto">
                    {waKinds
                      .filter((k) => k !== waKindFor(o.status))
                      .map((k) => {
                        const href = waLink(o.phone, k, o);
                        return href ? (
                          <a key={k} href={href} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">
                            <MessageCircle size={14} className="text-[#25D366]" /> {WA_LABEL[k]}
                          </a>
                        ) : null;
                      })}
                  </div>
                </details>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Box title="Order Items" icon={ShoppingBag}>
            <ul className="grid list-none grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              {o.lines.map((li, i) => {
                const unitPrice = li.price ?? 0;
                return (
                  <li key={i} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start gap-3">
                      {li.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={li.image} alt="" className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 bg-white object-contain p-1" />
                      ) : (
                        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400"><ImageOff size={18} /></span>
                      )}
                      <div className="min-w-0">
                        {li.productNumericId ? (
                          <Link href={`/admin/products/${li.productNumericId}`} className="line-clamp-2 font-semibold text-slate-800 hover:text-violet-700">{li.title}</Link>
                        ) : (
                          <p className="line-clamp-2 font-semibold text-slate-800">{li.title}</p>
                        )}
                        <span className="mt-1 inline-block rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-600">{li.variant || "Default"}</span>
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Price</dt><dd className="text-slate-700">{money(unitPrice, o.currency)}</dd></div>
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Qty</dt><dd className="text-slate-700">{li.quantity}</dd></div>
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Total</dt><dd className="font-bold text-slate-900">{money(unitPrice * li.quantity, o.currency)}</dd></div>
                    </dl>
                  </li>
                );
              })}
            </ul>
            <dl className="divide-y divide-dashed divide-slate-200 border-t border-slate-100 bg-slate-50 px-5 py-2 text-sm">
              <div className="flex justify-between py-2.5 text-slate-500"><dt>Original amount</dt><dd className="font-semibold text-slate-700">{money(o.subtotal, o.currency)}</dd></div>
              <div className="flex justify-between py-2.5 text-slate-500"><dt>Delivery cost</dt><dd className="font-semibold text-slate-700">{parseFloat(o.shipping) > 0 ? money(o.shipping, o.currency) : "Free"}</dd></div>
              <div className="flex justify-between py-2.5 text-slate-500"><dt>Discount</dt><dd className="font-semibold text-rose-500">-{money(discount, o.currency)}</dd></div>
              <div className="flex justify-between py-3 text-base"><dt className="font-medium text-slate-600">Total to collect</dt><dd className="font-bold text-slate-900">{money(o.total, o.currency)}</dd></div>
            </dl>
          </Box>

          {o.note && (
            <Box title="Customer note" icon={StickyNote}>
              <p className="whitespace-pre-line px-5 py-4 text-sm text-slate-600">{o.note}</p>
            </Box>
          )}
        </div>

        <div className="space-y-5">
          <Box title="Internal note" icon={StickyNote} className="print:hidden">
            <OrderNote orderId={o.id} initial={o.adminNote} />
          </Box>

          <Box title="Customer" icon={User}>
            <div className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="vm-accent-grad grid h-12 w-12 shrink-0 place-items-center rounded-full text-base font-bold">{(o.customer[0] || "?").toUpperCase()}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{o.customer}</p>
                  {o.customerNumericId ? (
                    <Link href={`/admin/customers/${o.customerNumericId}`} className="text-xs text-violet-600 hover:underline">View profile ↗</Link>
                  ) : (
                    <span className="text-xs text-slate-400">Guest</span>
                  )}
                </div>
              </div>
              <dl className="mt-3">
                <Row label="Email"><span className="break-all"><Mail size={13} className="mr-1.5 inline text-slate-400" />{o.email}</span></Row>
                <Row label="Phone">
                  {o.phone ? <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1.5 hover:text-violet-700"><Phone size={13} className="text-slate-400" /> {o.phone}</a> : ""}
                </Row>
                {customerOrders > 1 && <Row label="Orders">{customerOrders} in total</Row>}
              </dl>
            </div>
          </Box>

          <Box title="Payment" icon={CreditCard}>
            <dl className="px-5 py-3">
              <Row label="Status">
                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${paid ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-500"}`}>{paid ? "Paid (cash received)" : "Unpaid"}</span>
              </Row>
              <Row label="Method"><span className="inline-flex items-center gap-1.5"><Banknote size={14} className="text-emerald-500" /> Cash on Delivery</span></Row>
              <Row label="Amount"><span className="text-base font-bold">{money(o.total, o.currency)}</span></Row>
            </dl>
          </Box>

          <Box title="Delivery Address" icon={MapPin}>
            <dl className="px-5 py-3">
              <Row label="Name">{sa.name || o.customer}</Row>
              <Row label="Phone">{sa.phone || o.phone}</Row>
              <Row label="Address">{[sa.address1, sa.address2].filter(Boolean).join(", ")}</Row>
              <Row label="City">{sa.city}</Row>
              {sa.province && <Row label="Emirate">{sa.province}</Row>}
              {sa.zip && <Row label="Zip">{sa.zip}</Row>}
              <Row label="Country">{sa.country}</Row>
            </dl>
          </Box>

          <Box title="Emails" icon={Mail} className="print:hidden">
            {emails.length === 0 ? (
              <p className="px-5 py-4 text-sm text-slate-400">No emails for this order yet. <Link href="/admin/emails" className="font-medium text-violet-600 hover:underline">Email settings</Link></p>
            ) : (
              <ul className="list-none divide-y divide-slate-100">
                {emails.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 px-5 py-2.5 text-sm">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${e.status === "sent" ? "bg-emerald-500" : e.status === "failed" ? "bg-rose-500" : "bg-amber-400"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-slate-700">{TEMPLATE_INFO[e.template as keyof typeof TEMPLATE_INFO]?.label || e.template}</span>
                      <span className="block truncate text-xs text-slate-400" title={e.error || ""}>{e.to_email} · {e.status === "skipped" ? "not sent" : e.status}</span>
                    </span>
                    <span className="text-xs text-slate-400">{dateTime(new Date(e.created_at).toISOString())}</span>
                  </li>
                ))}
              </ul>
            )}
          </Box>

          <Box title="Timeline" icon={History} className="print:hidden">
            <ol className="relative list-none space-y-4 px-5 py-4 text-sm">
              <li className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
                <span className="flex-1 text-slate-700">Order placed</span>
                <span className="text-xs text-slate-400">{dateTime(o.createdAt)}</span>
              </li>
              {o.history.map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-violet-400" />
                  <span className="flex-1 text-slate-700">{STATUS_LABEL[h.status as OrderStatus] || h.status}</span>
                  <span className="text-xs text-slate-400">{dateTime(h.at)}</span>
                </li>
              ))}
            </ol>
          </Box>

          <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm print:hidden">
            <h2 className="text-sm font-semibold text-rose-700">Delete order</h2>
            <p className="mt-1 text-xs text-slate-500">
              Removes it from the panel for good (e.g. a test or duplicate order). If it was not delivered yet, its items go back in stock.
              To keep a record instead, use “Cancel order”.
            </p>
            <div className="mt-3">
              <DeleteOrderButton ids={[o.id]} redirectTo="/admin/orders" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

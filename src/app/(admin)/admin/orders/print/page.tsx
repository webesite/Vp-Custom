import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { sql } from "@/lib/db";
import { guard } from "@/lib/admin/guard";
import { getOrderDetail } from "@/lib/admin/order-workflow";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getSiteSettings } from "@/lib/data/site-config";
import { dateTime, money } from "../../_components/ui";
import { PrintButton } from "../[id]/print-button";

export const dynamic = "force-dynamic";
export const metadata = { title: `Delivery slips | ${ADMIN_BRAND.adminTitle}` };

const thumb = (src: string) =>
  src && src.startsWith("/media/") ? `${src}${src.includes("?") ? "&" : "?"}width=120` : src;

/* Delivery slips for one or more orders: /admin/orders/print?ids=1,2,3 (one slip per printed page). */
export default async function PrintSlipsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const ids = ((await searchParams).ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^\d+$/.test(s))
    .slice(0, 50);

  const [orders, shopRows, site] = await Promise.all([
    Promise.all(ids.map((id) => getOrderDetail(id))).then((l) => l.filter((o): o is NonNullable<typeof o> => o !== null)),
    sql<{ value: { phone?: string } }>("SELECT value FROM settings WHERE key = 'shop'").catch(() => []),
    getSiteSettings().catch(() => null),
  ]);
  const storePhone = shopRows[0]?.value?.phone || "";
  const printLogo = ADMIN_BRAND.printLogoSrc;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm print:hidden">
        <Link href="/admin/orders" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Back to orders"><ArrowLeft size={18} /></Link>
        <p className="flex-1 text-sm text-slate-600"><b className="text-slate-800">{orders.length}</b> delivery slip{orders.length === 1 ? "" : "s"} — each prints on its own page (A4 or A5).</p>
        {orders.length > 0 && <PrintButton />}
      </div>

      {orders.length === 0 && <p className="rounded-2xl bg-white p-10 text-center text-sm text-slate-400">No orders selected.</p>}

      <div className="space-y-6 print:space-y-0">
        {orders.map((o) => {
          const sa = o.shippingAddress;
          const phone = sa.phone || o.phone;
          return (
            <article key={o.id} className="mx-auto max-w-[800px] break-after-page overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:shadow-none">
              {/* header */}
              <header className="flex items-center justify-between gap-4 border-b-4 border-[#d4a017] bg-[#064e3b] px-6 py-4 text-white print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${printLogo}?width=360`}
                  alt={ADMIN_BRAND.fullName}
                  className="h-9 w-auto max-w-[190px] object-contain"
                />
                <div className="text-right text-xs leading-relaxed text-emerald-100">
                  <p className="font-semibold text-white">Delivery slip</p>
                  {storePhone && <p>Call / WhatsApp {storePhone}</p>}
                </div>
              </header>

              {/* order strip */}
              <section className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-slate-300 px-6 py-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Order</p>
                  <p className="font-mono text-3xl font-extrabold leading-none">{o.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Placed {dateTime(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border-2 border-slate-900 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">Cash on delivery</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{o.items} item{o.items === 1 ? "" : "s"}</span>
                </div>
              </section>

              {/* address + cash */}
              <section className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-[1fr_260px] print:grid-cols-[1fr_260px]">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Deliver to</p>
                  <p className="mt-1 text-xl font-bold">{sa.name || o.customer}</p>
                  {phone && <p className="mt-0.5 font-mono text-lg font-bold tracking-wide">{phone}</p>}
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {[sa.address1, sa.address2].filter(Boolean).join(", ")}
                    <br />
                    {[sa.city, sa.province].filter(Boolean).join(", ")}
                    {sa.country && (<><br />{sa.country}</>)}
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border-[3px] border-slate-900 p-4 text-center">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em]">Collect in cash</p>
                  <p className="mt-1 text-4xl font-extrabold leading-tight">{money(o.total, o.currency)}</p>
                  <p className="mt-1 text-xs text-slate-500">{parseFloat(o.shipping) > 0 ? `incl. delivery ${money(o.shipping, o.currency)}` : "free delivery"}</p>
                </div>
              </section>

              {/* items */}
              <section className="px-6">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-left text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-2">Item</th>
                      <th className="w-16 py-2 text-center">Qty</th>
                      <th className="w-28 py-2 text-right">Price</th>
                      <th className="w-28 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.lines.map((li, i) => {
                      const unitPrice = li.price ?? 0;
                      return (
                        <tr key={i} className="border-b border-slate-200">
                          <td className="py-2.5">
                            <div className="flex items-center gap-3">
                              {li.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={thumb(li.image)} alt="" className="h-11 w-11 shrink-0 rounded-md border border-slate-200 object-contain" />
                              ) : null}
                              <div>
                                <p className="font-semibold leading-snug">{li.title}</p>
                                {li.variant && <p className="text-xs text-slate-500">{li.variant}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 text-center text-lg font-extrabold">{li.quantity}</td>
                          <td className="py-2.5 text-right">{money(unitPrice, o.currency)}</td>
                          <td className="py-2.5 text-right font-semibold">{money(unitPrice * li.quantity, o.currency)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr><td colSpan={3} className="pt-3 text-right text-slate-500">Subtotal</td><td className="pt-3 text-right">{money(o.subtotal, o.currency)}</td></tr>
                    <tr><td colSpan={3} className="pt-1 text-right text-slate-500">Delivery</td><td className="pt-1 text-right">{parseFloat(o.shipping) > 0 ? money(o.shipping, o.currency) : "Free"}</td></tr>
                    <tr><td colSpan={3} className="pt-2 text-right text-base font-extrabold">Total to collect</td><td className="pt-2 text-right text-base font-extrabold">{money(o.total, o.currency)}</td></tr>
                  </tfoot>
                </table>
              </section>

              {o.note && (
                <section className="mx-6 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm print:[-webkit-print-color-adjust:exact]">
                  <b>Customer note:</b> {o.note}
                </section>
              )}

              {/* signatures */}
              <section className="grid grid-cols-2 gap-6 px-6 pb-6 pt-8 text-xs text-slate-500">
                <div><div className="h-10 border-b border-slate-400" /><p className="mt-1">Received by (name &amp; signature)</p></div>
                <div><div className="h-10 border-b border-slate-400" /><p className="mt-1">Date &amp; time</p></div>
              </section>
              <footer className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-center text-xs text-slate-500 print:[-webkit-print-color-adjust:exact]">
                Thank you for shopping with {ADMIN_BRAND.fullName}{storePhone ? ` · ${storePhone}` : ""}
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}

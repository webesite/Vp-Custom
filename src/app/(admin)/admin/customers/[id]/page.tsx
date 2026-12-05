import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Banknote, MapPin, MessageCircle, Phone, PieChart, ShoppingCart, Wallet } from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getCustomerDetailV2 } from "@/lib/admin/customers-v2";
import { STATUS_SQL, type OrderStatus } from "@/lib/admin/order-workflow";
import { sql } from "@/lib/db";
import { StatusBadge, dateTime, money, whatsappUrl } from "../../_components/ui";
import { CustomerNotes } from "./notes";
import { DeleteCustomerButton } from "./delete-customer";

export const dynamic = "force-dynamic";
export const metadata = { title: `Customer | ${ADMIN_BRAND.adminTitle}` };

type Ico = React.ComponentType<{ size?: number; className?: string }>;

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="min-w-0 break-all text-right text-slate-600">{children || "—"}</span>
    </div>
  );
}

function Tile({ cls, value, label, icon: Icon, iconCls, href }: { cls: string; value: string; label: string; icon: Ico; iconCls: string; href?: string }) {
  return (
    <div className={`rounded-2xl p-5 ${cls}`}>
      <div className="flex items-start justify-between">
        <Icon size={30} className={iconCls} />
        <div className="text-right">
          <p className="text-2xl font-bold text-slate-800">{value}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        </div>
      </div>
      {href && (
        <p className="mt-3 text-right">
          <Link href={href} className="text-sm font-medium text-indigo-500 hover:underline">View all →</Link>
        </p>
      )}
    </div>
  );
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await guard();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const c = await getCustomerDetailV2(id).catch(() => null);
  if (!c) notFound();

  const orders = await sql<{
    id: string;
    number: number;
    total: string;
    st: OrderStatus;
    lines: { quantity?: number }[] | null;
    created_at: Date;
  }>(
    `SELECT o.id::text, o.number, o.total::text, ${STATUS_SQL} AS st, o.lines, o.created_at
       FROM orders o
      WHERE o.customer_id = $1
      ORDER BY o.created_at DESC
      LIMIT 50`,
    [Number(id)],
  );

  const live = orders.filter((o) => o.st !== "cancelled" && o.st !== "returned");
  const spent = live.reduce((s, o) => s + parseFloat(o.total || "0"), 0);
  const collected = orders.filter((o) => o.st === "delivered").reduce((s, o) => s + parseFloat(o.total || "0"), 0);
  const itemsOf = (lines: { quantity?: number }[] | null) => (Array.isArray(lines) ? lines.reduce((a, li) => a + Number(li.quantity || 0), 0) : 0);
  const items = live.reduce((s, o) => s + itemsOf(o.lines), 0);
  const joined = c.createdAt ? dateTime(c.createdAt) : "—";
  const name = c.name || c.email || "Customer";
  const wa = whatsappUrl(c.phone, `Hi ${name.split(" ")[0] || ""}, this is ${ADMIN_BRAND.fullName}. `);

  const addresses = c.addresses.map((a, idx) => {
    const label = [a.address1, a.address2, a.city, a.province, a.country].filter(Boolean).join(", ");
    return {
      id: String(a.id || idx),
      label: label || "Address",
      isDefault: Boolean(a.isDefault || idx === 0),
    };
  });

  return (
    <div className="space-y-5">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={16} /> Customers</Link>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Left: profile */}
        <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <h2 className="border-b border-slate-100 px-5 py-4 text-[15px] font-semibold text-slate-800">Customer Details</h2>
          <div className="p-5">
            <span className="vm-accent-grad grid h-24 w-24 place-items-center rounded-2xl text-4xl font-bold shadow-sm">{(name[0] || "?").toUpperCase()}</span>
            <p className="mt-3 text-lg font-semibold text-slate-800">{name}</p>
            <p className="text-sm text-slate-500">Joining date {joined}</p>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:brightness-95">
                <MessageCircle size={16} /> WhatsApp
              </a>
            )}

            <div className="mt-5 rounded-2xl bg-slate-100 p-3">
              <p className="px-1 pb-2 text-sm font-semibold text-slate-700">Customer information</p>
              <div className="divide-y divide-slate-100 rounded-xl bg-white">
                <InfoRow label="Name">{name}</InfoRow>
                <InfoRow label="Email">{c.email}</InfoRow>
                <InfoRow label="Phone">{c.phone ? <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 hover:text-violet-700"><Phone size={13} /> {c.phone}</a> : ""}</InfoRow>
                <InfoRow label="Status">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold text-white ${live.length ? "bg-emerald-500" : "bg-slate-400"}`}>{live.length ? "Buyer" : "No orders yet"}</span>
                </InfoRow>
              </div>
              <div className="mt-3 divide-y divide-slate-100 rounded-xl bg-white">
                <InfoRow label="Number of orders">{orders.length}</InfoRow>
                <InfoRow label="Items bought">{items}</InfoRow>
                <InfoRow label="Total spent">{money(spent)}</InfoRow>
              </div>
            </div>

            {addresses.length > 0 && (
              <div className="mt-5">
                <p className="pb-2 text-sm font-semibold text-slate-700">Addresses</p>
                <ul className="list-none space-y-2">
                  {addresses.map((a) => (
                    <li key={a.id} className="flex items-start gap-2 rounded-xl border border-slate-100 p-3 text-sm text-slate-600">
                      <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="flex-1">{a.label}</span>
                      {a.isDefault && <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-600">Default</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Right */}
        <div className="space-y-5 xl:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tile cls="bg-slate-100" value={money(spent)} label="Total spent" icon={PieChart} iconCls="text-indigo-500" />
            <Tile cls="bg-emerald-50" value={String(live.length)} label="Live orders" icon={ShoppingCart} iconCls="text-emerald-500" href="#orders" />
            <Tile cls="bg-orange-50" value={money(collected)} label="Cash collected" icon={Wallet} iconCls="text-amber-500" />
          </div>

          <section id="orders" className="rounded-2xl border border-slate-100 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-5 py-4 text-[15px] font-semibold text-slate-800">Latest Orders</h2>
            {orders.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-slate-400">Sorry! No result found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Order number · time</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-center">Items</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link href={`/admin/orders/${o.id}`} className="rounded-md bg-violet-50 px-2 py-0.5 font-mono text-[12.5px] font-bold text-violet-700 hover:bg-violet-100">#{o.number}</Link>
                          <span className="ml-2 text-xs text-slate-400">{dateTime(o.created_at.toISOString())}</span>
                        </td>
                        <td className="px-3 py-3"><StatusBadge status={o.st} /></td>
                        <td className="px-3 py-3 text-center text-slate-600">{itemsOf(o.lines)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-emerald-600">{money(o.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <CustomerNotes id={c.id} note={c.note} tags={c.tags.join(", ")} />
          <div className="flex justify-end"><DeleteCustomerButton ids={[c.id]} redirectTo="/admin/customers" /></div>
          <p className="flex items-center gap-1.5 text-xs text-slate-400"><Banknote size={13} /> All orders are cash on delivery. &quot;Cash collected&quot; counts delivered orders only.</p>
        </div>
      </div>
    </div>
  );
}

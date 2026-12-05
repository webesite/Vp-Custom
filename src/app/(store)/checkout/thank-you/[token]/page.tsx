import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrderByToken } from "@/lib/data/orders";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
import { CartRefresh } from "@/components/cart/CartRefresh";

export const metadata: Metadata = { title: { absolute: "Thank you for your order" }, robots: { index: false } };

/** Order confirmation (link carries the order's private token). */
export default async function ThankYou({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [order, fmt] = await Promise.all([getOrderByToken(token), getMoneyFormats()]);
  if (!order) notFound();
  const money = (n: number) => formatMoney(n, fmt.money);
  const a = order.address;
  return (
    <section className="min-h-[70svh] bg-zinc-50 py-14 sm:py-20">
      <CartRefresh />
      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-6">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-full bg-brand/15 text-brand flex items-center justify-center">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
          </div>
          <p className="text-xs font-black uppercase tracking-widest text-zinc-400">Order #{order.number}</p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">{order.cancelled ? "This order was cancelled" : `Thank you, ${a.name.split(" ")[0]}!`}</h1>
          {!order.cancelled && <p className="text-sm text-zinc-500">Your order is confirmed. We&apos;ll call you on {a.phone} to arrange delivery. Pay in cash when it arrives.</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-2 text-sm">
            <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Delivery address</h2>
            <p className="font-bold text-zinc-900">{a.name}</p>
            <p className="text-zinc-600">{a.address1}</p>
            {a.address2 && <p className="text-zinc-600">{a.address2}</p>}
            <p className="text-zinc-600">{a.city}, {a.province}</p>
            <p className="text-zinc-600">{a.phone}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-2 text-sm">
            <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Payment</h2>
            <p className="font-bold text-zinc-900">Cash on Delivery</p>
            <p className="text-zinc-600">{money(order.total)}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-4">
          <ul className="space-y-3">
            {order.lines.map((l, i) => (
              <li key={i} className="flex gap-3 items-center">
                <div className="w-14 h-14 rounded-xl flex-shrink-0 bg-zinc-50 border border-zinc-200">{l.image && <ShopImage src={l.image} width={120} alt={l.title} className="w-full h-full object-contain p-1" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-zinc-900 line-clamp-2">{l.title}</p>
                  <p className="text-xs text-zinc-400">× {l.quantity}</p>
                </div>
                <span className="text-sm font-black text-zinc-950">{money(l.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-bold">{money(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd className="font-bold">{order.shipping > 0 ? money(order.shipping) : "Free"}</dd></div>
            <div className="flex justify-between items-end pt-2 border-t border-zinc-100"><dt className="text-[10px] uppercase font-black tracking-widest text-zinc-500">Total</dt><dd className="text-xl font-black">{money(order.total)}</dd></div>
          </dl>
        </div>
        <div className="text-center">
          <a href="/" className="inline-flex px-7 py-4 rounded-full text-[11px] font-black uppercase tracking-widest bg-zinc-950 text-white hover:bg-brand">Continue shopping</a>
        </div>
      </div>
    </section>
  );
}

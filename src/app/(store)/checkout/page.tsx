import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getCart } from "@/lib/data/cart";
import { getCheckoutSettings, getMoneyFormats } from "@/lib/data/shop";
import { EMIRATES, shippingFor } from "@/lib/data/orders";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: { absolute: "Checkout" }, robots: { index: false } };

/** Cash-on-delivery checkout (replaces Shopify Checkout). */
export default async function CheckoutPage() {
  const id = (await cookies()).get("vp_cart")?.value;
  const [cart, fmt, settings] = await Promise.all([id ? getCart(id).catch(() => null) : null, getMoneyFormats(), getCheckoutSettings()]);
  const money = (n: number) => formatMoney(n, fmt.money);

  if (!cart || !cart.lines.length) {
    return (
      <section className="min-h-[60svh] bg-zinc-50 py-20">
        <div className="max-w-xl mx-auto px-5 text-center space-y-5">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">Checkout</h1>
          <p className="text-sm text-zinc-500">Your cart is empty.</p>
          <a href="/collections/all" className="inline-flex px-7 py-4 rounded-full text-[11px] font-black uppercase tracking-widest bg-zinc-950 text-white hover:bg-brand">Continue shopping</a>
        </div>
      </section>
    );
  }

  const shipping = shippingFor(cart.subtotal, settings);
  const total = cart.subtotal + shipping;
  return (
    <section className="relative min-h-[70svh] bg-zinc-50 py-14 sm:py-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex items-baseline justify-between gap-4 mb-8">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">Checkout</h1>
          <a href="/cart" className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900">Back to cart</a>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
          <CheckoutForm emirates={EMIRATES} note={cart.note} />
          <aside className="lg:sticky lg:top-24 rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-5 order-first lg:order-none">
            <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500">Order summary</h2>
            <ul className="space-y-3">
              {cart.lines.map((l) => (
                <li key={l.id} className="flex gap-3 items-center">
                  <div className="relative w-14 h-14 rounded-xl flex-shrink-0 bg-zinc-50 border border-zinc-200 flex items-center justify-center">
                    {l.image && <ShopImage src={l.image} width={120} alt={l.imageAlt} className="w-full h-full object-contain p-1" />}
                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-zinc-950 text-white text-[10px] font-black flex items-center justify-center">{l.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-900 line-clamp-2">{l.productTitle}</p>
                    {!l.defaultVariantOnly && <p className="text-xs text-zinc-400">{l.variantTitle}</p>}
                  </div>
                  <span className="text-sm font-black text-zinc-950">{money(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-bold text-zinc-900">{money(cart.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd className="font-bold text-zinc-900">{shipping > 0 ? money(shipping) : "Free"}</dd></div>
              <div className="flex justify-between items-end pt-2 border-t border-zinc-100"><dt className="text-[10px] uppercase font-black tracking-widest text-zinc-500">Total</dt><dd className="text-2xl font-black text-zinc-950">{money(total)}</dd></div>
            </dl>
          </aside>
        </div>
      </div>
    </section>
  );
}

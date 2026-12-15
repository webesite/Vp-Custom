import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getCart } from "@/lib/data/cart";
import { getCheckoutSettings, getMoneyFormats } from "@/lib/data/shop";
import { getSiteSettings } from "@/lib/data/site-config";
import { getWhatsappNumber } from "@/lib/data/contact";
import { EMIRATES, shippingFor } from "@/lib/data/orders";
import { imageUrl } from "@/lib/theme/settings";
import { lineChoices } from "@/lib/cart-display";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: { absolute: "Checkout" }, robots: { index: false } };

const DEFAULT_TRUST = ["100% authentic, sealed products", "Pay cash or card when it arrives", "We confirm every order on WhatsApp"];

/** Cash-on-delivery checkout (replaces Shopify Checkout). */
export default async function CheckoutPage() {
  const id = (await cookies()).get("vp_cart")?.value;
  const [cart, fmt, settings, site] = await Promise.all([
    id ? getCart(id).catch(() => null) : null,
    getMoneyFormats(),
    getCheckoutSettings(),
    getSiteSettings(),
  ]);
  const co = site.checkout ?? {};

  if (!cart || !cart.lines.length) {
    return (
      <section className="vp-co vp-co--empty">
        <div className="vp-co__empty">
          <h1>{co.heading?.trim() || "Checkout"}</h1>
          <p>Your cart is empty.</p>
          <a href="/collections/all" className="vp-co__btn">Continue shopping</a>
        </div>
      </section>
    );
  }

  const whatsapp = await getWhatsappNumber(co.helpWhatsapp);
  const trust = (co.trustPoints ?? []).map((t) => t.trim()).filter(Boolean);
  const cod = (co.paymentLabels ?? []).find((p) => p?.key === "cod")?.label?.trim();

  return (
    <CheckoutForm
      emirates={EMIRATES}
      note={cart.note}
      lines={cart.lines.map((l) => ({
        id: l.id,
        title: l.productTitle,
        variant: lineChoices(l, site.productPage?.showColour !== false),
        quantity: l.quantity,
        total: l.lineTotal,
        image: l.image ? imageUrl(l.image, 160) : null,
        url: l.url,
      }))}
      subtotal={cart.subtotal}
      shipping={shippingFor(cart.subtotal, settings)}
      freeShippingOver={settings.freeShippingOver}
      minOrder={settings.minOrder}
      moneyFormat={fmt.money}
      text={{
        heading: co.heading?.trim() || "Checkout",
        button: co.buttonLabel?.trim() || "Place order",
        confirmNote: co.confirmNote?.trim() || "We'll WhatsApp you to confirm your order before we send it. You pay only when it arrives.",
        vatNote: co.vatNote?.trim() || "",
        codLabel: cod || "Cash on delivery",
      }}
      trust={trust.length ? trust : DEFAULT_TRUST}
      cityPromises={(co.cityPromises ?? []).filter((c) => c?.city?.trim() && c?.promise?.trim())}
      whatsapp={whatsapp}
    />
  );
}

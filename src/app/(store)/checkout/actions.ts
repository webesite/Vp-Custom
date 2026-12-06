"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getCart } from "@/lib/data/cart";
import { getCheckoutSettings } from "@/lib/data/shop";
import { getDiscountsConfig } from "@/lib/data/site-config";
import { prettyMobile, uaeMobile } from "@/lib/phone";
import { CheckoutError, EMIRATES, placeOrder, shippingFor, type CheckoutInput } from "@/lib/data/orders";

export type CheckoutFormValues = CheckoutInput & { promoCode?: string };
export type CheckoutState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof CheckoutFormValues, string>>;
  values?: Partial<CheckoutFormValues>;
};

export type PromoPreviewResult =
  | { ok: true; code: string; discount: number; subtotal: number; shipping: number; total: number; label: string }
  | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function validatePromo(
  codeRaw: string,
  subtotal: number,
): Promise<{ ok: true; code: string; discount: number; label: string } | { ok: false; error: string }> {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a promo code." };
  const discounts = await getDiscountsConfig();
  const match = discounts.find((d) => d.active && d.code.trim().toUpperCase() === code);
  if (!match) return { ok: false, error: "Invalid or expired promo code." };
  if (match.minOrder > 0 && subtotal < match.minOrder) {
    return { ok: false, error: `Minimum order for ${match.code} is AED ${match.minOrder.toFixed(2)}.` };
  }
  const discount =
    match.type === "percentage"
      ? Math.round(subtotal * (Math.min(100, Math.max(0, match.value)) / 100) * 100) / 100
      : Math.min(subtotal, Math.round(Math.max(0, match.value) * 100) / 100);
  const label = match.type === "percentage" ? `${match.value}% off` : `AED ${match.value} off`;
  return { ok: true, code: match.code, discount, label };
}

export async function previewPromoCodeAction(codeRaw: string): Promise<PromoPreviewResult> {
  const jar = await cookies();
  const cartId = jar.get("vp_cart")?.value;
  if (!cartId) return { ok: false, error: "Your cart is empty." };
  const [cart, settings] = await Promise.all([getCart(cartId).catch(() => null), getCheckoutSettings()]);
  if (!cart || !cart.lines.length) return { ok: false, error: "Your cart is empty." };
  const res = await validatePromo(codeRaw, cart.subtotal);
  if (!res.ok) return res;
  const shipping = shippingFor(cart.subtotal, settings);
  const total = Math.max(0, Math.round((cart.subtotal + shipping - res.discount) * 100) / 100);
  return { ok: true, code: res.code, discount: res.discount, subtotal: cart.subtotal, shipping, total, label: res.label };
}

export async function placeOrderAction(_prev: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const v = (k: keyof CheckoutFormValues, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
  const promoCode = v("promoCode", 60).toUpperCase();
  const values: CheckoutFormValues = {
    name: v("name", 120),
    phone: v("phone", 20),
    email: v("email", 200),
    emirate: v("emirate", 40),
    city: v("city", 120),
    address1: v("address1", 300),
    address2: v("address2", 300),
    note: v("note", 2000),
    promoCode,
  };
  if (String(fd.get("company_website") ?? "")) return { error: "Something went wrong. Please try again.", values }; // honeypot

  const fieldErrors: CheckoutState["fieldErrors"] = {};
  if (values.name.length < 2) fieldErrors.name = "Please enter your full name.";
  const mobile = uaeMobile(values.phone);
  if (!mobile) fieldErrors.phone = "Enter a UAE mobile number, like 50 123 4567.";
  else values.phone = `+971 ${prettyMobile(mobile)}`;
  if (values.email && !EMAIL.test(values.email)) fieldErrors.email = "Enter a valid email";
  if (!(EMIRATES as readonly string[]).includes(values.emirate)) fieldErrors.emirate = "Select an emirate";
  if (values.city.length < 2) fieldErrors.city = "Enter your area / city";
  if (values.address1.length < 4) fieldErrors.address1 = "Enter your address";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const jar = await cookies();
  const cartId = jar.get("vp_cart")?.value;
  if (!cartId) return { error: "Your cart is empty.", values };

  let appliedPromo: { code: string; discount: number } | null = null;
  if (promoCode) {
    const cart = await getCart(cartId).catch(() => null);
    if (!cart || !cart.lines.length) return { error: "Your cart is empty.", values };
    const promo = await validatePromo(promoCode, cart.subtotal);
    if (!promo.ok) {
      return { fieldErrors: { promoCode: promo.error }, values };
    }
    appliedPromo = { code: promo.code, discount: promo.discount };
  }

  let token: string;
  try {
    token = (await placeOrder(cartId, values)).token;
    if (appliedPromo && appliedPromo.discount > 0) {
      await sql(
        `UPDATE orders
            SET discount = $1,
                total = GREATEST(0, ROUND((subtotal + shipping - $1)::numeric, 2)),
                attributes = attributes || $2::jsonb
          WHERE token = $3`,
        [appliedPromo.discount, JSON.stringify([{ name: "promo_code", value: appliedPromo.code }]), token],
      );
    }
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message, values };
    console.error("[checkout]", e);
    return { error: "We couldn't place your order. Please try again.", values };
  }
  jar.delete("vp_cart");
  redirect(`/checkout/thank-you/${token}`);
}

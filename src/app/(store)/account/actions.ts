"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { uaeMobile } from "@/lib/phone";
import { orderMatchesMobile } from "@/lib/data/customer-account";
import { endCustomerSession, startCustomerSession } from "@/lib/customer-session";

export type LoginState = { error?: string; mobile?: string; order?: string };

// best-effort brute-force guard: 8 failed tries per IP per 15 minutes (per server instance)
const fails = new Map<string, { n: number; until: number }>();
const WINDOW = 15 * 60 * 1000;

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const rawMobile = String(form.get("mobile") ?? "").trim();
  const rawOrder = String(form.get("order") ?? "").trim();
  const values = { mobile: rawMobile.slice(0, 30), order: rawOrder.slice(0, 20) };
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const f = fails.get(ip);
  if (f && f.until > Date.now() && f.n >= 8) return { ...values, error: "Too many tries. Please wait 15 minutes, or WhatsApp us for help." };

  // UAE mobiles normalise to 9 digits; other numbers (older / international orders) match on their last 9 digits
  const digits = rawMobile.replace(/\D/g, "");
  const mobile = uaeMobile(rawMobile) || (digits.length >= 9 ? digits.slice(-9) : "");
  const number = Number(rawOrder.replace(/[^\d]/g, ""));
  if (!mobile) return { ...values, error: "Enter the UAE mobile number you ordered with, e.g. 050 123 4567." };
  if (!number) return { ...values, error: "Enter your order number, e.g. 1001 (it's in your order confirmation)." };

  if (!(await orderMatchesMobile(mobile, number))) {
    const cur = f && f.until > Date.now() ? f : { n: 0, until: Date.now() + WINDOW };
    fails.set(ip, { n: cur.n + 1, until: cur.until });
    await new Promise((r) => setTimeout(r, 600));
    return { ...values, error: "We couldn't find that order for this mobile number. Check both and try again." };
  }
  fails.delete(ip);
  await startCustomerSession(mobile);
  redirect("/account");
}

export async function logoutAction() {
  await endCustomerSession();
  redirect("/account");
}

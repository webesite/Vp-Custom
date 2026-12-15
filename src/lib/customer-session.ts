import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/core/config/env";

/** Customer "account" session: a signed cookie holding the customer's UAE mobile (9 digits). No passwords —
 *  customers sign in with their mobile + any order number they placed with it (see account/actions.ts). */
export const CUSTOMER_COOKIE = "vp_customer";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const sign = (payload: string) =>
  crypto.createHmac("sha256", `${env.ADMIN_SESSION_SECRET || "vp-default"}|vappods-customer-v1`).update(payload).digest("base64url");

export async function startCustomerSession(mobile: string) {
  const payload = `${mobile}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(CUSTOMER_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

/** The signed-in customer's mobile (last 9 digits, "5XXXXXXXX" for UAE), or null. */
export async function currentCustomerMobile(): Promise<string | null> {
  const raw = (await cookies()).get(CUSTOMER_COOKIE)?.value ?? "";
  const m = /^(\d{9})\.(\d+)\.([\w-]+)$/.exec(raw);
  if (!m) return null;
  const expected = sign(`${m[1]}.${m[2]}`);
  if (m[3].length !== expected.length || !crypto.timingSafeEqual(Buffer.from(m[3]), Buffer.from(expected))) return null;
  return Number(m[2]) * 1000 > Date.now() ? m[1] : null;
}

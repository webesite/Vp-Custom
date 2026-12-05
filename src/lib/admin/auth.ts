import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/core/config/env";
import { sql, tx } from "@/lib/db";
import {
  OWNER_ID,
  adminFromToken,
  can,
  checkStaffLogin,
  createSession,
  endAllSessions,
  endSession,
  ensureOwnerRow,
  type AdminUser,
  type Perm,
} from "./staff";

export const SESSION_COOKIE = "vp_admin_session";
const KEY = "admin_password";

export type AuthState = { configured: boolean; setupNeeded: boolean; authed: boolean };

let cached: { value: string | null; at: number } | null = null;

async function storedHash(fresh = false): Promise<string | null> {
  if (!fresh && cached && Date.now() - cached.at < 30_000) return cached.value;
  const rows = await sql<{ value: unknown }>("SELECT value FROM settings WHERE key = $1", [KEY]);
  const v = rows[0]?.value;
  const hash = typeof v === "string" ? v : v && typeof v === "object" && "hash" in v ? String((v as { hash?: string }).hash ?? "") : null;
  cached = { value: hash || null, at: Date.now() };
  return cached.value;
}

async function storeHash(hash: string): Promise<void> {
  await tx(async (c) => {
    await c.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
      [KEY, JSON.stringify({ hash })],
    );
    await c.query("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ('owner', 'admin.password.set', 'settings', $1)", [KEY]);
  });
  cached = { value: hash, at: Date.now() };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(password, salt, 64);
  const orig = Buffer.from(hash, "hex");
  return calc.length === orig.length && crypto.timingSafeEqual(calc, orig);
}

const tokenFor = (stored: string) =>
  crypto.createHmac("sha256", `${stored}|${env.ADMIN_SESSION_SECRET || "vp-default"}`).update("vappods-admin-session-v1").digest("hex");

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export async function adminForToken(cookieToken: string | undefined): Promise<AdminUser | null> {
  if (!cookieToken) return null;
  const stored = await storedHash();
  return adminFromToken(cookieToken, stored ? tokenFor(stored) : null);
}

export async function currentAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return adminForToken(token);
}

export async function getAuthState(cookieToken?: string): Promise<AuthState> {
  if (!env.ADMIN_SESSION_SECRET) return { configured: false, setupNeeded: false, authed: false };
  const stored = await storedHash();
  if (!stored) return { configured: true, setupNeeded: true, authed: false };
  const token = cookieToken ?? (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return { configured: true, setupNeeded: false, authed: false };
  return { configured: true, setupNeeded: false, authed: Boolean(await adminForToken(token)) };
}

export async function requireAdmin(): Promise<AdminUser> {
  const me = await currentAdmin();
  if (!me) throw new Error("Unauthorized — please sign in again.");
  return me;
}

export async function requirePerm(perm: Perm | "owner"): Promise<AdminUser> {
  const me = await requireAdmin();
  if (perm === "owner" ? !me.isOwner : !can(me, perm)) {
    throw new Error("You do not have permission for this action.");
  }
  return me;
}

export async function setupPassword(code: string, password: string, meta?: { ua?: string; ip?: string }): Promise<string> {
  if (!env.ADMIN_SETUP_CODE) throw new Error("ADMIN_SETUP_CODE is not set on the server.");
  if (!safeEqual(code, env.ADMIN_SETUP_CODE)) throw new Error("Wrong setup code.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (await storedHash(true)) throw new Error("A password is already set. Sign in instead.");
  const stored = hashPassword(password);
  await storeHash(stored);
  await ensureOwnerRow();
  return createSession(OWNER_ID, meta);
}

export async function login(password: string, email?: string, meta?: { ua?: string; ip?: string }): Promise<string> {
  const cleanEmail = (email || "").trim();
  if (cleanEmail) {
    const staff = await checkStaffLogin(cleanEmail, password);
    if (!staff) throw new Error("Wrong email or password.");
    return createSession(staff.id, meta);
  }
  const stored = await storedHash(true);
  if (!stored) throw new Error("The panel is not set up yet.");
  if (!verifyPassword(password, stored)) throw new Error("Wrong password.");
  await ensureOwnerRow();
  return createSession(OWNER_ID, meta);
}

export async function changePassword(current: string, next: string, exceptSessionHash?: string | null): Promise<string> {
  const stored = await storedHash(true);
  if (!stored || !verifyPassword(current, stored)) throw new Error("Current password is wrong.");
  if (next.length < 8) throw new Error("New password must be at least 8 characters.");
  const fresh = hashPassword(next);
  await storeHash(fresh);
  await endAllSessions(OWNER_ID, exceptSessionHash);
  return tokenFor(fresh);
}

export { endSession };

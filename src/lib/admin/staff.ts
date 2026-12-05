import "server-only";
import crypto from "node:crypto";
import { sql, tx } from "@/lib/db";

/* ------------------------------------------------------------------ */
/*  Admin accounts: Owner (panel password, full access) and Staff     */
/*  accounts (email + password) with granular permissions.            */
/*  Sessions live in admin_sessions (sha256 of cookie token, 7d).     */
/* ------------------------------------------------------------------ */

export const OWNER_ID = "owner";
export const SESSION_DAYS = 7;

export const PERMISSIONS = [
  { key: "reports", group: "Overview", label: "Dashboard & sales reports", desc: "Sales numbers, charts, download reports" },
  { key: "orders.view", group: "Orders", label: "See orders", desc: "Order list, order details, new-order alerts" },
  { key: "orders.manage", group: "Orders", label: "Handle orders", desc: "Confirm / ship / deliver / cancel, notes, slips, returns" },
  { key: "orders.delete", group: "Orders", label: "Delete orders", desc: "Remove orders permanently" },
  { key: "catalog", group: "Catalog", label: "Products, categories & stock", desc: "Add and edit products, prices, stock, categories" },
  { key: "customers.view", group: "Customers", label: "See customers & messages", desc: "Customer list, details, contact messages" },
  { key: "customers.manage", group: "Customers", label: "Manage customers", desc: "Notes, delete, export customer list" },
  { key: "marketing", group: "Customers", label: "Email marketing", desc: "Campaigns and subscribers" },
  { key: "website", group: "Website", label: "Website & theme content", desc: "Theme, homepage, menu, blog, pages, media, metaobjects, SEO" },
  { key: "settings", group: "Settings", label: "Settings", desc: "Store, checkout, emails, tracking, redirects" },
] as const;

export type Perm = (typeof PERMISSIONS)[number]["key"];
export const ALL_PERMS: Perm[] = PERMISSIONS.map((p) => p.key);

export const ROLE_PRESETS: { key: string; label: string; desc: string; perms: Perm[] }[] = [
  { key: "orders", label: "Order handler", desc: "Takes and handles orders", perms: ["orders.view", "orders.manage", "customers.view"] },
  { key: "catalog", label: "Catalog editor", desc: "Products, stock and website content", perms: ["catalog", "website"] },
  { key: "marketing", label: "Marketing", desc: "Campaigns, website content, reports", perms: ["marketing", "website", "reports", "customers.view"] },
  {
    key: "manager",
    label: "Store manager",
    desc: "Everything except settings and deleting orders",
    perms: ["reports", "orders.view", "orders.manage", "catalog", "customers.view", "customers.manage", "marketing", "website"],
  },
  { key: "full", label: "Full access", desc: "Everything except managing staff", perms: [...ALL_PERMS] },
];

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  isOwner: boolean;
  perms: Perm[];
  sessionHash: string | null;
}

export const can = (u: AdminUser | null | undefined, p: Perm): boolean => Boolean(u && (u.isOwner || u.perms.includes(p)));

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const sessionHashOf = sha;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) {
    crypto.scryptSync(password || "x", "0".repeat(32), 64);
    return false;
  }
  const calc = crypto.scryptSync(password, salt, 64);
  const orig = Buffer.from(hash, "hex");
  return calc.length === orig.length && crypto.timingSafeEqual(calc, orig);
}

const cleanPerms = (list: unknown): Perm[] =>
  (Array.isArray(list) ? list : []).filter((x): x is Perm => ALL_PERMS.includes(x as Perm));

export async function ensureOwnerRow(): Promise<void> {
  await sql("INSERT INTO admin_users (id, name, role) VALUES ($1, 'Owner', 'owner') ON CONFLICT (id) DO NOTHING", [OWNER_ID]);
}

export async function createSession(userId: string, meta: { ua?: string; ip?: string } = {}): Promise<string> {
  const token = crypto.randomBytes(32).toString("base64url");
  await sql(
    `INSERT INTO admin_sessions (token_hash, user_id, expires_at, user_agent, ip)
     VALUES ($1, $2, now() + ($3 || ' days')::interval, $4, $5)`,
    [sha(token), userId, String(SESSION_DAYS), (meta.ua || "").slice(0, 300), (meta.ip || "").slice(0, 60)],
  );
  await sql("DELETE FROM admin_sessions WHERE expires_at < now()").catch(() => {});
  return token;
}

export async function endSession(token: string | undefined): Promise<void> {
  if (!token) return;
  const h = sha(token);
  await sql("DELETE FROM admin_sessions WHERE token_hash = $1", [h]);
  await sql("DELETE FROM push_subscriptions WHERE session_hash = $1", [h]).catch(() => {});
}

export async function endAllSessions(userId: string, exceptHash?: string | null): Promise<void> {
  if (exceptHash) {
    await sql("DELETE FROM admin_sessions WHERE user_id = $1 AND token_hash <> $2", [userId, exceptHash]);
    await sql("DELETE FROM push_subscriptions WHERE user_id = $1 AND session_hash <> $2", [userId, exceptHash]).catch(() => {});
  } else {
    await sql("DELETE FROM admin_sessions WHERE user_id = $1", [userId]);
    await sql("DELETE FROM push_subscriptions WHERE user_id = $1", [userId]).catch(() => {});
  }
}

export async function adminFromToken(cookieToken: string | undefined, legacyOwnerToken: string | null): Promise<AdminUser | null> {
  if (!cookieToken) return null;
  const h = sha(cookieToken);
  const rows = await sql<{
    id: string;
    name: string;
    email: string | null;
    role: string;
    permissions: string[];
    active: boolean;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.permissions, u.active
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [h],
  ).catch(() => []);

  const row = rows[0];
  if (row) {
    if (!row.active) return null;
    sql(
      "UPDATE admin_sessions SET last_seen_at = now(), expires_at = now() + ($2 || ' days')::interval WHERE token_hash = $1",
      [h, String(SESSION_DAYS)],
    ).catch(() => {});
    const isOwner = row.role === "owner" || row.id === OWNER_ID;
    return {
      id: row.id,
      name: row.name,
      email: row.email || "",
      isOwner,
      perms: isOwner ? [...ALL_PERMS] : cleanPerms(row.permissions),
      sessionHash: h,
    };
  }

  if (legacyOwnerToken && cookieToken.length === legacyOwnerToken.length) {
    try {
      if (crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(legacyOwnerToken))) {
        await ensureOwnerRow().catch(() => {});
        const owner = await sql<{ name: string; email: string | null }>("SELECT name, email FROM admin_users WHERE id = $1", [OWNER_ID]).catch(() => []);
        return {
          id: OWNER_ID,
          name: owner[0]?.name || "Owner",
          email: owner[0]?.email || "",
          isOwner: true,
          perms: [...ALL_PERMS],
          sessionHash: null,
        };
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

export async function checkStaffLogin(email: string, password: string): Promise<AdminUser | null> {
  const clean = email.trim().toLowerCase();
  if (!clean || !password) return null;
  const rows = await sql<{
    id: string;
    name: string;
    email: string;
    password_hash: string | null;
    role: string;
    permissions: string[];
    active: boolean;
  }>(
    "SELECT id, name, email, password_hash, role, permissions, active FROM admin_users WHERE lower(email) = $1 LIMIT 1",
    [clean],
  );
  const u = rows[0];
  if (!u || !u.active || u.role === "owner") {
    verifyPassword(password, null);
    return null;
  }
  if (!verifyPassword(password, u.password_hash)) return null;
  await sql("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [u.id]);
  return { id: u.id, name: u.name, email: u.email, isOwner: false, perms: cleanPerms(u.permissions), sessionHash: null };
}

export const ROUTE_PERMS: [string, Perm | "owner"][] = [
  ["/admin/staff", "owner"],
  ["/admin/orders", "orders.view"],
  ["/admin/products", "catalog"],
  ["/admin/collections", "catalog"],
  ["/admin/stock", "catalog"],
  ["/admin/reviews", "catalog"],
  ["/admin/flavors", "catalog"],
  ["/admin/customers", "customers.view"],
  ["/admin/messages", "customers.view"],
  ["/admin/marketing", "marketing"],
  ["/admin/content", "website"],
  ["/admin/theme", "website"],
  ["/admin/metaobjects", "website"],
  ["/admin/menu", "website"],
  ["/admin/menus", "website"],
  ["/admin/blog", "website"],
  ["/admin/articles", "website"],
  ["/admin/pages", "website"],
  ["/admin/media", "website"],
  ["/admin/files", "website"],
  ["/admin/seo", "website"],
  ["/admin/settings", "settings"],
  ["/admin/redirects", "settings"],
  ["/admin/emails", "settings"],
  ["/admin/discounts", "settings"],
  ["/admin/tracking", "settings"],
  ["/admin/reports", "reports"],
];

export function allowedPath(u: AdminUser, pathname: string): boolean {
  if (u.isOwner) return true;
  if (pathname === "/admin/account" || pathname.startsWith("/admin/account/")) return true;
  if (pathname === "/admin" || pathname === "/admin/") return can(u, "reports");
  for (const [prefix, need] of ROUTE_PERMS) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return need === "owner" ? false : can(u, need);
    }
  }
  return false;
}

export function homeFor(u: AdminUser): string {
  if (u.isOwner || can(u, "reports")) return "/admin";
  if (can(u, "orders.view")) return "/admin/orders";
  if (can(u, "catalog")) return "/admin/products";
  if (can(u, "customers.view")) return "/admin/customers";
  if (can(u, "marketing")) return "/admin/marketing";
  if (can(u, "website")) return "/admin/theme";
  if (can(u, "settings")) return "/admin/settings";
  return "/admin/account";
}

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Perm[];
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  sessions: number;
}

export async function listStaff(): Promise<StaffRow[]> {
  await ensureOwnerRow();
  const rows = await sql<{
    id: string;
    name: string;
    email: string | null;
    role: string;
    permissions: string[];
    active: boolean;
    last_login_at: Date | null;
    created_at: Date;
    sessions: string;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.permissions, u.active, u.last_login_at, u.created_at,
            (SELECT count(*)::text FROM admin_sessions s WHERE s.user_id = u.id AND s.expires_at > now()) AS sessions
       FROM admin_users u
      ORDER BY (u.role = 'owner') DESC, u.created_at ASC`,
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email || "",
    role: r.role,
    permissions: r.role === "owner" ? [...ALL_PERMS] : cleanPerms(r.permissions),
    active: r.active,
    lastLoginAt: r.last_login_at ? r.last_login_at.toISOString() : null,
    createdAt: r.created_at.toISOString(),
    sessions: Number(r.sessions || 0),
  }));
}

export async function createStaff(input: { name: string; email: string; password: string; permissions: unknown }, actor: string): Promise<string> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (!input.password || input.password.length < 8) throw new Error("Password must be at least 8 characters.");
  const perms = cleanPerms(input.permissions);
  const id = `staff_${crypto.randomBytes(8).toString("hex")}`;
  const hash = hashPassword(input.password);
  await tx(async (c) => {
    const dup = await c.query("SELECT 1 FROM admin_users WHERE lower(email) = $1", [email]);
    if (dup.rowCount) throw new Error("Someone already uses that email.");
    await c.query(
      "INSERT INTO admin_users (id, name, email, password_hash, role, permissions) VALUES ($1, $2, $3, $4, 'staff', $5)",
      [id, name, email, hash, perms],
    );
    await c.query(
      "INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'staff.create', 'admin_users', $2, $3)",
      [actor, id, JSON.stringify({ name, email, perms })],
    );
  });
  return id;
}

export async function updateStaff(
  id: string,
  input: { name?: string; email?: string; password?: string; permissions?: unknown; active?: boolean },
  actor: string,
): Promise<void> {
  if (id === OWNER_ID) throw new Error("Edit the owner account from My account.");
  const rows = await sql<{ id: string }>("SELECT id FROM admin_users WHERE id = $1", [id]);
  if (!rows.length) throw new Error("Staff member not found.");
  const sets: string[] = ["updated_at = now()"];
  const params: unknown[] = [];
  let i = 1;
  if (input.name !== undefined) {
    const n = input.name.trim();
    if (!n) throw new Error("Enter a name.");
    sets.push(`name = $${i++}`);
    params.push(n);
  }
  if (input.email !== undefined) {
    const e = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error("Enter a valid email address.");
    const dup = await sql("SELECT 1 FROM admin_users WHERE lower(email) = $1 AND id <> $2", [e, id]);
    if (dup.length) throw new Error("Someone already uses that email.");
    sets.push(`email = $${i++}`);
    params.push(e);
  }
  if (input.password) {
    if (input.password.length < 8) throw new Error("Password must be at least 8 characters.");
    sets.push(`password_hash = $${i++}`);
    params.push(hashPassword(input.password));
  }
  if (input.permissions !== undefined) {
    sets.push(`permissions = $${i++}`);
    params.push(cleanPerms(input.permissions));
  }
  if (input.active !== undefined) {
    sets.push(`active = $${i++}`);
    params.push(Boolean(input.active));
  }
  params.push(id);
  await sql(`UPDATE admin_users SET ${sets.join(", ")} WHERE id = $${i}`, params);
  if (input.active === false || input.password) await endAllSessions(id);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'staff.update', 'admin_users', $2)", [actor, id]);
}

export async function deleteStaff(id: string, actor: string): Promise<void> {
  if (id === OWNER_ID) throw new Error("The owner account cannot be deleted.");
  await endAllSessions(id);
  await sql("DELETE FROM admin_users WHERE id = $1", [id]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'staff.delete', 'admin_users', $2)", [actor, id]);
}

export async function updateMyProfile(user: AdminUser, input: { name: string; email: string }): Promise<void> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Enter your name.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (email) {
    const dup = await sql("SELECT 1 FROM admin_users WHERE lower(email) = $1 AND id <> $2", [email, user.id]);
    if (dup.length) throw new Error("Someone else already uses that email.");
  }
  await ensureOwnerRow();
  await sql("UPDATE admin_users SET name = $1, email = $2, updated_at = now() WHERE id = $3", [name, email || null, user.id]);
}

export async function changeStaffPassword(user: AdminUser, currentPassword: string, newPassword: string): Promise<void> {
  if (user.isOwner) throw new Error("Owner password is changed via auth.changePassword.");
  if (!newPassword || newPassword.length < 8) throw new Error("New password must be at least 8 characters.");
  const rows = await sql<{ password_hash: string | null }>("SELECT password_hash FROM admin_users WHERE id = $1", [user.id]);
  if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) throw new Error("Current password is wrong.");
  await sql("UPDATE admin_users SET password_hash = $1, updated_at = now() WHERE id = $2", [hashPassword(newPassword), user.id]);
  await endAllSessions(user.id, user.sessionHash);
}

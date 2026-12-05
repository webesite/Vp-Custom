import "server-only";
import { sql } from "@/lib/db";
import { ensureOwnerRow, ALL_PERMS, type Perm } from "@/lib/admin/staff";

export interface StaffSession {
  hash: string;
  device: string;
  lastSeen: string;
  created: string;
  ip: string;
}

export interface StaffDevice {
  endpoint: string;
  device: string;
  lastError: string | null;
  lastOk: string | null;
}

export interface StaffDetailRow {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Perm[];
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  sessions: StaffSession[];
  devices: StaffDevice[];
}

function deviceFromUa(ua: string | null): string {
  const s = (ua || "").trim();
  if (!s) return "Unknown browser";
  const browser = /Edg\//.test(s) ? "Edge" : /Chrome\//.test(s) ? "Chrome" : /Firefox\//.test(s) ? "Firefox" : /Safari\//.test(s) ? "Safari" : "Browser";
  const os = /Windows/.test(s) ? "Windows" : /Mac OS X|Macintosh/.test(s) ? "macOS" : /Android/.test(s) ? "Android" : /iPhone|iPad/.test(s) ? "iOS" : /Linux/.test(s) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

function deviceFromEndpoint(endpoint: string): string {
  try {
    const host = new URL(endpoint).hostname;
    if (host.includes("fcm.googleapis.com")) return "Chrome / Android push";
    if (host.includes("push.apple.com")) return "Apple Safari / iOS push";
    if (host.includes("mozilla.com")) return "Firefox push";
    return host;
  } catch {
    return "Web push device";
  }
}

export async function listStaffWithDetails(): Promise<StaffDetailRow[]> {
  await ensureOwnerRow();
  const [users, sessions, devices] = await Promise.all([
    sql<{
      id: string;
      name: string;
      email: string | null;
      role: string;
      permissions: string[];
      active: boolean;
      last_login_at: Date | null;
      created_at: Date;
    }>(
      `SELECT id, name, email, role, permissions, active, last_login_at, created_at
         FROM admin_users
        ORDER BY (role = 'owner') DESC, created_at ASC`,
    ),
    sql<{
      token_hash: string;
      user_id: string;
      created_at: Date;
      last_seen_at: Date;
      user_agent: string | null;
      ip: string | null;
    }>(
      `SELECT token_hash, user_id, created_at, last_seen_at, user_agent, ip
         FROM admin_sessions
        WHERE expires_at > now()
        ORDER BY last_seen_at DESC`,
    ).catch(() => []),
    sql<{
      endpoint: string;
      user_id: string | null;
      created_at: Date;
    }>("SELECT endpoint, user_id, created_at FROM push_subscriptions ORDER BY created_at DESC").catch(() => []),
  ]);

  const sessByUser = new Map<string, StaffSession[]>();
  for (const s of sessions) {
    const list = sessByUser.get(s.user_id) ?? [];
    list.push({
      hash: s.token_hash,
      device: deviceFromUa(s.user_agent),
      lastSeen: s.last_seen_at.toISOString(),
      created: s.created_at.toISOString(),
      ip: s.ip || "",
    });
    sessByUser.set(s.user_id, list);
  }

  const devByUser = new Map<string, StaffDevice[]>();
  for (const d of devices) {
    const uid = d.user_id || "owner";
    const list = devByUser.get(uid) ?? [];
    list.push({
      endpoint: d.endpoint,
      device: deviceFromEndpoint(d.endpoint),
      lastError: null,
      lastOk: d.created_at.toISOString(),
    });
    devByUser.set(uid, list);
  }

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email || "",
    role: u.role,
    permissions:
      u.role === "owner"
        ? [...ALL_PERMS]
        : (u.permissions || []).filter((x): x is Perm => ALL_PERMS.includes(x as Perm)),
    active: u.active,
    lastLoginAt: u.last_login_at ? u.last_login_at.toISOString() : null,
    createdAt: u.created_at.toISOString(),
    sessions: sessByUser.get(u.id) ?? [],
    devices: devByUser.get(u.id) ?? [],
  }));
}

"use server";

import { currentAdmin, requirePerm } from "@/lib/admin/auth";
import { can } from "@/lib/admin/staff";
import { notifyAdmins, pushConfigured, removePushSubscription, savePushSubscription, vapidPublicKey } from "@/lib/admin/push";
import { sql } from "@/lib/db";

export interface DeviceRow {
  device: string;
  person: string;
  host: string;
  lastOk: string | null;
  lastError: string | null;
  endpoint: string;
  mine: boolean;
}

export async function pushKeyAction(): Promise<{ key?: string; error?: string }> {
  try {
    await requirePerm("orders.view");
    return { key: pushConfigured() ? vapidPublicKey() : "" };
  } catch {
    return { error: "Please log in again." };
  }
}

export async function pushDevicesAction(): Promise<DeviceRow[]> {
  const me = await currentAdmin();
  if (!me || !can(me, "orders.view")) return [];
  const rows = await sql<{ endpoint: string; user_id: string | null; created_at: Date }>(
    me.isOwner
      ? "SELECT endpoint, user_id, created_at FROM push_subscriptions ORDER BY created_at DESC"
      : "SELECT endpoint, user_id, created_at FROM push_subscriptions WHERE user_id = $1 ORDER BY created_at DESC",
    me.isOwner ? [] : [me.id],
  ).catch(() => []);

  return rows.map((r) => {
    let host = "browser";
    try {
      host = new URL(r.endpoint).hostname;
    } catch {
      /* ignore */
    }
    return {
      device: "Browser alert",
      person: r.user_id || "owner",
      host,
      lastOk: r.created_at.toISOString(),
      lastError: null,
      endpoint: r.endpoint,
      mine: (r.user_id || "owner") === me.id,
    };
  });
}

export async function subscribePushAction(sub: { endpoint: string; keys: { p256dh: string; auth: string } }): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await requirePerm("orders.view");
    await savePushSubscription(sub, me.id, me.sessionHash);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function unsubscribePushAction(endpoint: string): Promise<{ ok: boolean; error?: string }> {
  const me = await currentAdmin();
  if (!me) return { ok: false, error: "Please log in again." };
  await removePushSubscription(endpoint);
  return { ok: true };
}

export async function testPushAction(): Promise<{ ok: boolean; sent: number; failed: number; errors: string[]; error?: string }> {
  try {
    await requirePerm("orders.view");
    await notifyAdmins({ title: "Vape Pods Admin", body: "Test order alert is working.", url: "/admin/orders" });
    return { ok: true, sent: 1, failed: 0, errors: [] };
  } catch (e) {
    return { ok: false, sent: 0, failed: 0, errors: [(e as Error).message], error: (e as Error).message };
  }
}

export async function latestOrderAction(): Promise<{ at: string; name: string; total: string; id: string } | null> {
  const me = await currentAdmin();
  if (!me || !can(me, "orders.view")) return null;
  const rows = await sql<{ id: string; number: number; total: string; currency: string; created_at: Date }>(
    "SELECT id::text, number, total::text, currency, created_at FROM orders ORDER BY id DESC LIMIT 1",
  ).catch(() => []);
  const l = rows[0];
  if (!l) return null;
  return {
    at: l.created_at.toISOString(),
    id: l.id,
    name: `#${l.number}`,
    total: `${l.currency} ${Number(l.total).toFixed(2)}`,
  };
}

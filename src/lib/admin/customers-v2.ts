import "server-only";
import { sql } from "@/lib/db";
import { like } from "./common";
import { STATUS_SQL } from "./order-workflow";

export interface CustomerListRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  ordersCount: number;
  totalSpent: number;
  acceptsMarketing: boolean;
  createdAt: string;
}

export async function listCustomersV2(opts: { q?: string; limit?: number; offset?: number } = {}): Promise<CustomerListRow[]> {
  const limit = Math.min(200, Math.max(1, opts.limit ?? 80));
  const offset = Math.max(0, opts.offset ?? 0);
  const where = opts.q?.trim()
    ? `WHERE c.first_name ILIKE $1 OR c.last_name ILIKE $1 OR COALESCE(c.email,'') ILIKE $1 OR COALESCE(c.phone,'') ILIKE $1`
    : "";
  const params: unknown[] = opts.q?.trim() ? [like(opts.q.trim()), limit, offset] : [limit, offset];
  const limitSql = opts.q?.trim() ? "LIMIT $2 OFFSET $3" : "LIMIT $1 OFFSET $2";

  const rows = await sql<{
    id: string;
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    accepts_marketing: boolean;
    addresses: { city?: string }[] | null;
    created_at: Date;
    orders_count: string;
    total_spent: string;
  }>(
    `SELECT c.id::text, c.first_name, c.last_name, c.email, c.phone, c.accepts_marketing, c.addresses, c.created_at,
            (SELECT count(*)::text FROM orders o WHERE o.customer_id = c.id AND ${STATUS_SQL} NOT IN ('cancelled','returned')) AS orders_count,
            COALESCE((SELECT sum(o.total) FROM orders o WHERE o.customer_id = c.id AND ${STATUS_SQL} NOT IN ('cancelled','returned')), 0)::text AS total_spent
       FROM customers c
       ${where}
      ORDER BY c.created_at DESC
      ${limitSql}`,
    params,
  );

  return rows.map((r) => ({
    id: r.id,
    name: [r.first_name, r.last_name].filter(Boolean).join(" ") || r.email || r.phone || `Customer #${r.id}`,
    email: r.email || "",
    phone: r.phone || "",
    city: Array.isArray(r.addresses) && r.addresses[0]?.city ? r.addresses[0].city : "",
    ordersCount: Number(r.orders_count || 0),
    totalSpent: Number(r.total_spent || 0),
    acceptsMarketing: Boolean(r.accepts_marketing),
    createdAt: r.created_at.toISOString(),
  }));
}

export async function getCustomerDetailV2(id: string) {
  const numId = Number(id);
  if (!Number.isFinite(numId) || numId <= 0) return null;
  const rows = await sql<{
    id: string;
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    note: string;
    tags: string[];
    accepts_marketing: boolean;
    addresses: Record<string, string>[];
    created_at: Date;
  }>("SELECT * FROM customers WHERE id = $1", [numId]);
  const c = rows[0];
  if (!c) return null;

  const orders = await sql<{
    id: string;
    number: number;
    total: string;
    currency: string;
    workflow_status: string | null;
    financial_status: string;
    fulfillment_status: string;
    cancelled_at: Date | null;
    created_at: Date;
  }>("SELECT id::text, number, total::text, currency, workflow_status, financial_status, fulfillment_status, cancelled_at, created_at FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50", [
    numId,
  ]);

  return {
    id: String(c.id),
    firstName: c.first_name,
    lastName: c.last_name,
    name: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || `Customer #${c.id}`,
    email: c.email || "",
    phone: c.phone || "",
    note: c.note || "",
    tags: c.tags || [],
    acceptsMarketing: Boolean(c.accepts_marketing),
    addresses: Array.isArray(c.addresses) ? c.addresses : [],
    createdAt: c.created_at.toISOString(),
    orders: orders.map((o) => ({
      id: o.id,
      name: `#${o.number}`,
      total: Number(o.total || 0).toFixed(2),
      currency: o.currency || "AED",
      status: o.workflow_status || (o.cancelled_at ? "cancelled" : o.fulfillment_status === "fulfilled" ? "delivered" : "new"),
      createdAt: o.created_at.toISOString(),
    })),
  };
}

export async function updateCustomerNote(id: string, note: string, tags: string[], actor: string): Promise<void> {
  await sql("UPDATE customers SET note = $1, tags = $2, updated_at = now() WHERE id = $3", [note, tags, Number(id)]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'customer.update', 'customers', $2)", [actor, id]);
}

export async function deleteCustomerV2(id: string, actor: string): Promise<void> {
  await sql("DELETE FROM customers WHERE id = $1", [Number(id)]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'customer.delete', 'customers', $2)", [actor, id]);
}

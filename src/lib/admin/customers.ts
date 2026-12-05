import "server-only";
import { sql } from "@/lib/db";
import { gid, idOf, like, offsetOf, paged, type PageInfo } from "./common";

export type CustomerRow = { id: string; legacyId: string; name: string; email: string | null; phone: string | null; ordersCount: number; amountSpent: string; currency: string; createdAt: string; tags: string[] };
export type CustomerDetail = CustomerRow & {
  note: string | null;
  marketing: string | null;
  addresses: string[][];
  orders: { legacyId: string; name: string; createdAt: string; total: string; financialStatus: string | null; fulfillmentStatus: string }[];
};

type Raw = { id: string; first_name: string; last_name: string; email: string | null; phone: string | null; created_at: Date; tags: string[]; n: number; spent: string | null };
const ROW = `SELECT c.id, c.first_name, c.last_name, c.email, c.phone, c.created_at, c.tags,
    (SELECT count(*)::int FROM orders WHERE customer_id = c.id AND cancelled_at IS NULL) AS n,
    (SELECT sum(total) FROM orders WHERE customer_id = c.id AND cancelled_at IS NULL) AS spent
  FROM customers c`;
const toRow = (c: Raw): CustomerRow => ({
  id: gid("Customer", c.id), legacyId: String(c.id), name: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || c.phone || "—",
  email: c.email, phone: c.phone, createdAt: c.created_at.toISOString(), tags: c.tags, ordersCount: c.n, amountSpent: c.spent ?? "0", currency: "AED",
});

export async function listCustomers(opts: { query?: string; after?: string | null; before?: string | null } = {}): Promise<{ rows: CustomerRow[]; pageInfo: PageInfo }> {
  const offset = offsetOf(opts);
  const q = (opts.query ?? "").trim();
  const rows = q
    ? await sql<Raw>(
        `${ROW} WHERE (c.first_name || ' ' || c.last_name) ILIKE $1 OR c.email ILIKE $1 OR c.phone ILIKE $1 OR $2 = ANY(c.tags) ORDER BY c.created_at DESC, c.id DESC OFFSET $3 LIMIT 51`,
        [like(q), q.replace(/^tag:/, ""), offset],
      )
    : await sql<Raw>(`${ROW} ORDER BY c.created_at DESC, c.id DESC OFFSET $1 LIMIT 51`, [offset]);
  return paged(rows.map(toRow), offset, 50);
}

type Addr = { name?: string; address1?: string; address2?: string; city?: string; province?: string; country?: string; phone?: string };

export async function getCustomer(legacyId: string): Promise<CustomerDetail | null> {
  const id = Number(legacyId);
  const c = (await sql<Raw & { note: string; accepts_marketing: boolean; addresses: Addr[] }>(
    `${ROW.replace("FROM customers c", ", c.note, c.accepts_marketing, c.addresses FROM customers c")} WHERE c.id = $1`,
    [id],
  ))[0];
  if (!c) return null;
  const orders = await sql<{ id: string; number: number; created_at: Date; total: string; financial_status: string; fulfillment_status: string; cancelled_at: Date | null }>(
    "SELECT id, number, created_at, total, financial_status, fulfillment_status, cancelled_at FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50",
    [id],
  );
  return {
    ...toRow(c),
    note: c.note || null,
    marketing: c.accepts_marketing ? "SUBSCRIBED" : "NOT_SUBSCRIBED",
    addresses: (c.addresses ?? []).map((a) => [a.name, a.address1, a.address2, [a.city, a.province].filter(Boolean).join(", "), a.country, a.phone].filter((x): x is string => Boolean(x))),
    orders: orders.map((o) => ({
      legacyId: String(o.id), name: `#${o.number}`, createdAt: o.created_at.toISOString(), total: o.total,
      financialStatus: o.financial_status.toUpperCase(), fulfillmentStatus: o.cancelled_at ? "CANCELLED" : o.fulfillment_status.toUpperCase(),
    })),
  };
}

export async function updateCustomerNoteTags(id: string, note: string, tags: string[]): Promise<void> {
  await sql("UPDATE customers SET note = $2, tags = $3, updated_at = now() WHERE id = $1", [idOf(id, "Customer"), note, tags]);
}

import "server-only";
import { sql, tx } from "@/lib/db";
import type { OrderLine } from "@/lib/data/orders";
import { gid, idOf, like, offsetOf, paged, type PageInfo } from "./common";

type Money = { amount: string; currencyCode: string };

export type OrderRow = {
  id: string; legacyId: string; name: string; createdAt: string; customer: string; email: string | null;
  total: Money; financialStatus: string | null; fulfillmentStatus: string; cancelledAt: string | null; itemCount: number;
};

export type OrderDetail = OrderRow & {
  note: string | null;
  tags: string[];
  phone: string | null;
  subtotal: Money; shipping: Money; discounts: Money; tax: Money;
  customerId: string | null;
  customerLegacyId: string | null;
  shippingAddress: string[];
  paymentGateways: string[];
  attributes: { key: string; value: string | null }[];
  lines: { id: string; title: string; variantTitle: string | null; sku: string | null; quantity: number; unfulfilled: number; total: Money; image: string | null; handle: string; attributes: { key: string; value: string }[] }[];
  fulfillmentOrders: { id: string; status: string; remaining: number }[];
  canMarkAsPaid: boolean;
  cancelReason: string | null;
  token: string;
};

type Raw = {
  id: string; number: number; created_at: Date; email: string | null; phone: string | null; total: string; currency: string; financial_status: string;
  fulfillment_status: string; cancelled_at: Date | null; lines: OrderLine[]; first_name: string | null; last_name: string | null; shipping_address: { name?: string };
};
const ROW = `SELECT o.id, o.number, o.created_at, o.email, o.phone, o.total, o.currency, o.financial_status, o.fulfillment_status, o.cancelled_at, o.lines,
    o.shipping_address, c.first_name, c.last_name FROM orders o LEFT JOIN customers c ON c.id = o.customer_id`;

const m = (amount: string | number, currencyCode: string): Money => ({ amount: String(amount), currencyCode });
const toRow = (o: Raw): OrderRow => ({
  id: gid("Order", o.id), legacyId: String(o.id), name: `#${o.number}`, createdAt: o.created_at.toISOString(), email: o.email,
  cancelledAt: o.cancelled_at ? o.cancelled_at.toISOString() : null,
  customer: o.shipping_address?.name || [o.first_name, o.last_name].filter(Boolean).join(" ") || o.phone || "—",
  total: m(o.total, o.currency), financialStatus: o.financial_status.toUpperCase(), fulfillmentStatus: o.cancelled_at ? "CANCELLED" : o.fulfillment_status.toUpperCase(),
  itemCount: o.lines.reduce((s, l) => s + l.quantity, 0),
});

/** Search: number (#1001 / 1001), name, phone, email; `status:open|unfulfilled|fulfilled|cancelled|paid|pending`. */
export async function listOrders(opts: { query?: string; after?: string | null; before?: string | null } = {}): Promise<{ rows: OrderRow[]; pageInfo: PageInfo }> {
  const offset = offsetOf(opts);
  const where: string[] = [];
  const params: unknown[] = [];
  let text = opts.query ?? "";
  text = text.replace(/\bstatus:(\w+)/gi, (_, v: string) => {
    const s = v.toLowerCase();
    if (s === "cancelled") where.push("o.cancelled_at IS NOT NULL");
    else if (s === "open") where.push("o.cancelled_at IS NULL AND o.fulfillment_status = 'unfulfilled'");
    else if (s === "unfulfilled" || s === "fulfilled") where.push(`o.fulfillment_status = '${s}'`);
    else if (s === "paid" || s === "pending") where.push(`o.financial_status = '${s}'`);
    return "";
  });
  const t = text.trim().replace(/^#/, "");
  if (t) {
    params.push(t, like(t));
    const exact = `$${params.length - 1}`;
    const n = `$${params.length}`;
    where.push(`(o.number::text = ${exact} OR o.email ILIKE ${n} OR o.phone ILIKE ${n} OR o.shipping_address->>'name' ILIKE ${n})`);
  }
  params.push(offset, 51);
  const rows = await sql<Raw>(`${ROW} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY o.created_at DESC, o.id DESC OFFSET $${params.length - 1} LIMIT $${params.length}`, params);
  return paged(rows.map(toRow), offset, 50);
}

export async function getOrder(legacyId: string): Promise<OrderDetail | null> {
  const o = (await sql<Raw & { customer_id: string | null; subtotal: string; shipping: string; discount: string; note: string; tags: string[]; attributes: { key: string; value: string }[]; payment_method: string; cancel_reason: string | null; token: string; shipping_address: Record<string, string> }>(
    `${ROW.replace("FROM orders o", ", o.customer_id, o.subtotal, o.shipping, o.discount, o.note, o.tags, o.attributes, o.payment_method, o.cancel_reason, o.token FROM orders o")} WHERE o.id = $1`,
    [Number(legacyId)],
  ))[0];
  if (!o) return null;
  const a = o.shipping_address ?? {};
  const fulfilled = o.fulfillment_status === "fulfilled";
  return {
    ...toRow(o),
    note: o.note || null,
    tags: o.tags,
    phone: o.phone,
    subtotal: m(o.subtotal, o.currency),
    shipping: m(o.shipping, o.currency),
    discounts: m(o.discount, o.currency),
    tax: m(0, o.currency),
    customerId: o.customer_id ? gid("Customer", o.customer_id) : null,
    customerLegacyId: o.customer_id ? String(o.customer_id) : null,
    shippingAddress: [a.name, a.address1, a.address2, [a.city, a.province].filter(Boolean).join(", "), a.country, a.phone].filter((x): x is string => Boolean(x)),
    paymentGateways: [o.payment_method === "cod" ? "Cash on Delivery" : o.payment_method],
    attributes: o.attributes ?? [],
    lines: o.lines.map((l, i) => ({
      id: String(i), title: l.title, variantTitle: l.variantTitle === "Default Title" ? null : l.variantTitle, sku: l.sku || null, quantity: l.quantity,
      unfulfilled: fulfilled || o.cancelled_at ? 0 : l.quantity, total: m((l.price * l.quantity).toFixed(2), o.currency), image: l.image, handle: l.handle, attributes: l.attributes ?? [],
    })),
    fulfillmentOrders: fulfilled || o.cancelled_at ? [] : [{ id: gid("Order", o.id), status: "OPEN", remaining: o.lines.reduce((s, l) => s + l.quantity, 0) }],
    canMarkAsPaid: !o.cancelled_at && o.financial_status === "pending",
    cancelReason: o.cancel_reason,
    token: o.token,
  };
}

export async function updateOrderNoteTags(id: string, note: string, tags: string[]): Promise<void> {
  await sql("UPDATE orders SET note = $2, tags = $3, updated_at = now() WHERE id = $1", [idOf(id, "Order"), note, tags]);
}

/** Cash-on-delivery orders: record the payment once collected. */
export async function markOrderPaid(id: string): Promise<void> {
  const r = await sql("UPDATE orders SET financial_status = 'paid', updated_at = now() WHERE id = $1 AND cancelled_at IS NULL AND financial_status = 'pending' RETURNING id", [idOf(id, "Order")]);
  if (!r.length) throw new Error("This order can't be marked as paid.");
}

/** Marks the whole order fulfilled (delivered / handed to the courier). */
export async function fulfillOrder(orderIds: string[]): Promise<void> {
  if (!orderIds.length) throw new Error("Nothing left to fulfil.");
  for (const id of orderIds) {
    const r = await sql("UPDATE orders SET fulfillment_status = 'fulfilled', updated_at = now() WHERE id = $1 AND cancelled_at IS NULL AND fulfillment_status = 'unfulfilled' RETURNING id", [idOf(id, "Order")]);
    if (!r.length) throw new Error("Nothing left to fulfil.");
  }
}

export const CANCEL_REASONS = ["CUSTOMER", "INVENTORY", "DECLINED", "FRAUD", "STAFF", "OTHER"] as const;

/** Cancels the order; restocking puts tracked quantities back. */
export async function cancelOrder(id: string, opts: { reason: string; restock: boolean }): Promise<void> {
  const n = idOf(id, "Order");
  await tx(async (c) => {
    const o = (await c.query<{ lines: OrderLine[]; cancelled_at: Date | null }>("SELECT lines, cancelled_at FROM orders WHERE id = $1 FOR UPDATE", [n])).rows[0];
    if (!o) throw new Error("Order not found.");
    if (o.cancelled_at) throw new Error("This order is already cancelled.");
    if (opts.restock) {
      for (const l of o.lines) await c.query("UPDATE variants SET inventory_qty = inventory_qty + $2 WHERE id = $1 AND track_inventory", [l.variantId, l.quantity]);
    }
    await c.query(
      "UPDATE orders SET cancelled_at = now(), cancel_reason = $2, financial_status = CASE WHEN financial_status = 'pending' THEN 'voided' ELSE financial_status END, updated_at = now() WHERE id = $1",
      [n, opts.reason],
    );
  });
}

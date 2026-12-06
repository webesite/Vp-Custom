import "server-only";
import { sql, tx } from "@/lib/db";
import { purge } from "./purge";

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "returned", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
};

export const STATUS_SQL = `COALESCE(
  NULLIF(o.workflow_status, ''),
  CASE
    WHEN o.cancelled_at IS NOT NULL THEN 'cancelled'
    WHEN upper(o.financial_status) IN ('REFUNDED', 'VOIDED') THEN 'returned'
    WHEN upper(o.fulfillment_status) = 'FULFILLED' THEN 'delivered'
    ELSE 'new'
  END
)`;

export interface OrderLineItem {
  title: string;
  variant: string;
  quantity: number;
  productId: string;
  productNumericId: string;
  variantId?: string;
  sku?: string;
  price?: number;
  image: string;
}

export interface OrderListItem {
  id: string;
  name: string;
  createdAt: string;
  customer: string;
  phone: string;
  city: string;
  total: string;
  currency: string;
  items: number;
  status: OrderStatus;
  samePhone24h: number;
  customerNumericId: string;
  lines: OrderLineItem[];
  next: OrderStatus[];
  adminNote: string;
  returnStatus: string;
}

type RawOrderLine = {
  variantId?: string | number;
  productId?: string | number;
  title?: string;
  variantTitle?: string;
  sku?: string;
  quantity?: number;
  price?: number | string;
  image?: string;
  attributes?: { key?: string; value?: string }[];
};

type RawOrderRow = {
  id: string;
  number: number;
  customer_id: string | null;
  email: string | null;
  phone: string | null;
  shipping_address: Record<string, string> | null;
  lines: RawOrderLine[] | null;
  subtotal: string;
  shipping: string;
  discount: string;
  total: string;
  currency: string;
  payment_method: string;
  financial_status: string;
  fulfillment_status: string;
  note: string;
  tags: string[];
  attributes: { name: string; value: string }[];
  cancelled_at: Date | null;
  cancel_reason: string | null;
  workflow_status: string | null;
  workflow_history: { status: string; at: string; by?: string; note?: string }[] | null;
  admin_note: string;
  return_status: string;
  created_at: Date;
  updated_at: Date;
  cust_first?: string | null;
  cust_last?: string | null;
  same_phone?: string;
};

const extractNum = (v: unknown): string => {
  const s = String(v ?? "");
  const m = /(\d+)$/.exec(s);
  return m ? m[1] : s;
};

export function deriveStatus(r: {
  workflow_status?: string | null;
  cancelled_at?: Date | null;
  financial_status?: string | null;
  fulfillment_status?: string | null;
}): OrderStatus {
  const ws = r.workflow_status as OrderStatus | undefined;
  if (ws && ORDER_STATUSES.includes(ws)) return ws;
  if (r.cancelled_at) return "cancelled";
  const fin = String(r.financial_status || "").toUpperCase();
  if (fin === "REFUNDED" || fin === "VOIDED") return "returned";
  const ful = String(r.fulfillment_status || "").toUpperCase();
  if (ful === "FULFILLED") return "delivered";
  return "new";
}

function toListItem(r: RawOrderRow): OrderListItem {
  const sa = r.shipping_address ?? {};
  const rawLines = Array.isArray(r.lines) ? r.lines : [];
  const status = deriveStatus(r);
  const custName =
    sa.name ||
    [sa.first_name || sa.firstName, sa.last_name || sa.lastName].filter(Boolean).join(" ") ||
    [r.cust_first, r.cust_last].filter(Boolean).join(" ") ||
    r.email ||
    "Guest";

  const lines: OrderLineItem[] = rawLines.map((l) => ({
    title: l.title || "Item",
    // customer choices (Flavour, Nicotine) sit next to the variant so the packer sees them
    variant: [
      l.variantTitle && l.variantTitle !== "Default Title" ? l.variantTitle : "",
      ...(Array.isArray(l.attributes) ? l.attributes : []).filter((a) => a?.key && a.value && !a.key.startsWith("_")).map((a) => `${a.key}: ${a.value}`),
    ]
      .filter(Boolean)
      .join(" · "),
    quantity: Number(l.quantity || 1),
    productId: String(l.productId || ""),
    productNumericId: extractNum(l.productId),
    variantId: l.variantId ? String(l.variantId) : undefined,
    sku: l.sku || "",
    price: Number(l.price || 0),
    image: l.image || "",
  }));

  return {
    id: String(r.id),
    name: `#${r.number}`,
    createdAt: r.created_at.toISOString(),
    customer: custName,
    phone: r.phone || sa.phone || "",
    city: sa.city || sa.province || "",
    total: Number(r.total || 0).toFixed(2),
    currency: r.currency || "AED",
    items: lines.reduce((s, l) => s + l.quantity, 0),
    status,
    samePhone24h: Number(r.same_phone || 0),
    customerNumericId: r.customer_id ? String(r.customer_id) : "",
    lines,
    next: NEXT_STATUSES[status] ?? [],
    adminNote: r.admin_note || "",
    returnStatus: r.return_status || "",
  };
}

export type OrderSort = "new" | "old" | "high" | "low";

export async function listOrders(opts: {
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  sort?: OrderSort;
  page?: number;
  perPage?: number;
  limit?: number;
  offset?: number;
} = {}): Promise<{
  orders: OrderListItem[];
  total: number;
  counts: Record<string, number>;
  amounts: Record<string, number>;
}> {
  const limit = Math.min(200, Math.max(1, opts.perPage ?? opts.limit ?? 30));
  const page = Math.max(1, opts.page ?? 1);
  const offset = opts.offset ?? (page - 1) * limit;
  const where: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (opts.status && opts.status !== "all" && ORDER_STATUSES.includes(opts.status as OrderStatus)) {
    where.push(`${STATUS_SQL} = $${i++}`);
    params.push(opts.status);
  }
  if (opts.from && /^\d{4}-\d{2}-\d{2}$/.test(opts.from)) {
    where.push(`(o.created_at AT TIME ZONE 'Asia/Dubai')::date >= $${i++}::date`);
    params.push(opts.from);
  }
  if (opts.to && /^\d{4}-\d{2}-\d{2}$/.test(opts.to)) {
    where.push(`(o.created_at AT TIME ZONE 'Asia/Dubai')::date <= $${i++}::date`);
    params.push(opts.to);
  }
  if (opts.q?.trim()) {
    const q = `%${opts.q.trim()}%`;
    where.push(
      `(CAST(o.number AS text) ILIKE $${i} OR COALESCE(o.email,'') ILIKE $${i} OR COALESCE(o.phone,'') ILIKE $${i} OR o.shipping_address::text ILIKE $${i})`,
    );
    params.push(q);
    i++;
  }

  const orderSql =
    opts.sort === "old"
      ? "o.created_at ASC"
      : opts.sort === "high"
        ? "o.total DESC, o.created_at DESC"
        : opts.sort === "low"
          ? "o.total ASC, o.created_at DESC"
          : "o.created_at DESC";

  const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [rows, totalRows, countRows] = await Promise.all([
    sql<RawOrderRow>(
      `SELECT o.*, c.first_name AS cust_first, c.last_name AS cust_last,
              (SELECT count(*)::text FROM orders o2
                WHERE o2.id <> o.id AND o2.phone IS NOT NULL AND o2.phone <> ''
                  AND o2.phone = o.phone
                  AND o2.created_at BETWEEN o.created_at - interval '24 hours' AND o.created_at + interval '24 hours') AS same_phone
         FROM orders o
         LEFT JOIN customers c ON c.id = o.customer_id
         ${wSql}
        ORDER BY ${orderSql}
        LIMIT $${i++} OFFSET $${i++}`,
      [...params, limit, offset],
    ),
    sql<{ n: string }>(`SELECT count(*)::text AS n FROM orders o ${wSql}`, params),
    sql<{ s: string; n: string; amt: string }>(
      `SELECT ${STATUS_SQL} AS s, count(*)::text AS n, COALESCE(sum(o.total), 0)::text AS amt FROM orders o GROUP BY 1`,
    ),
  ]);

  const counts: Record<string, number> = { all: 0 };
  const amounts: Record<string, number> = {};
  for (const s of ORDER_STATUSES) {
    counts[s] = 0;
    amounts[s] = 0;
  }
  for (const r of countRows) {
    const n = Number(r.n || 0);
    const a = Number(r.amt || 0);
    counts[r.s] = n;
    amounts[r.s] = a;
    counts.all += n;
  }

  return { orders: rows.map(toListItem), total: Number(totalRows[0]?.n || 0), counts, amounts };
}

export async function getOrderDetail(id: string) {
  const numId = Number(extractNum(id));
  if (!Number.isFinite(numId) || numId <= 0) return null;
  const rows = await sql<RawOrderRow>(
    `SELECT o.*, c.first_name AS cust_first, c.last_name AS cust_last
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE o.id = $1`,
    [numId],
  );
  const r = rows[0];
  if (!r) return null;
  const item = toListItem(r);
  return {
    ...item,
    email: r.email || "",
    subtotal: Number(r.subtotal || 0).toFixed(2),
    shipping: Number(r.shipping || 0).toFixed(2),
    discount: Number(r.discount || 0).toFixed(2),
    paymentMethod: r.payment_method || "cod",
    financialStatus: r.financial_status,
    fulfillmentStatus: r.fulfillment_status,
    shippingAddress: r.shipping_address ?? {},
    note: r.note || "",
    tags: r.tags || [],
    attributes: Array.isArray(r.attributes) ? r.attributes : [],
    history: Array.isArray(r.workflow_history) ? r.workflow_history : [],
    cancelReason: r.cancel_reason || "",
  };
}

export async function setOrderStatus(id: string, nextStatus: OrderStatus, actor: string, note = ""): Promise<void> {
  const numId = Number(extractNum(id));
  if (!Number.isFinite(numId)) throw new Error("Invalid order id.");
  await tx(async (c) => {
    const res = await c.query<RawOrderRow & { stock_restored: boolean }>("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [numId]);
    const o = res.rows[0];
    if (!o) throw new Error("Order not found.");

    const history = Array.isArray(o.workflow_history) ? o.workflow_history : [];
    history.push({ status: nextStatus, at: new Date().toISOString(), by: actor, ...(note ? { note } : {}) });

    const financial =
      nextStatus === "delivered" ? "paid" : nextStatus === "returned" ? "refunded" : nextStatus === "cancelled" ? "voided" : o.financial_status;
    const fulfillment = nextStatus === "delivered" || nextStatus === "shipped" ? "fulfilled" : o.fulfillment_status;
    const cancelledAt = nextStatus === "cancelled" ? o.cancelled_at || new Date() : nextStatus === "new" ? null : o.cancelled_at;

    let restored = Boolean(o.stock_restored);
    if ((nextStatus === "cancelled" || nextStatus === "returned") && !restored) {
      const lines = Array.isArray(o.lines) ? o.lines : [];
      for (const l of lines) {
        const vid = Number(extractNum(l.variantId));
        const qty = Math.max(0, Number(l.quantity || 0));
        if (vid > 0 && qty > 0) {
          await c.query("UPDATE variants SET inventory_qty = inventory_qty + $1 WHERE id = $2 AND track_inventory = true", [qty, vid]);
        }
      }
      restored = true;
    }

    await c.query(
      `UPDATE orders
          SET workflow_status = $1,
              workflow_history = $2::jsonb,
              financial_status = $3,
              fulfillment_status = $4,
              cancelled_at = $5,
              stock_restored = $6,
              updated_at = now()
        WHERE id = $7`,
      [nextStatus, JSON.stringify(history), financial, fulfillment, cancelledAt, restored, numId],
    );
    await c.query("INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'order.status', 'orders', $2, $3)", [
      actor,
      String(numId),
      JSON.stringify({ status: nextStatus, note }),
    ]);
  });
  purge({ kind: "product" });
}

export async function saveOrderNote(id: string, adminNote: string, actor: string): Promise<void> {
  const numId = Number(extractNum(id));
  await sql("UPDATE orders SET admin_note = $1, updated_at = now() WHERE id = $2", [adminNote.slice(0, 2000), numId]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'order.note', 'orders', $2)", [actor, String(numId)]);
}

export async function setReturnStatus(id: string, returnStatus: string, actor: string): Promise<void> {
  const numId = Number(extractNum(id));
  await sql("UPDATE orders SET return_status = $1, updated_at = now() WHERE id = $2", [returnStatus, numId]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'order.return', 'orders', $2, $3)", [
    actor,
    String(numId),
    JSON.stringify({ returnStatus }),
  ]);
}

export async function deleteOrder(id: string, actor: string): Promise<void> {
  const numId = Number(extractNum(id));
  await sql("DELETE FROM orders WHERE id = $1", [numId]);
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'order.delete', 'orders', $2)", [actor, String(numId)]);
}

export async function listDraftOrders() {
  return sql<{
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    total: string;
    currency: string;
    status: string;
    note: string;
    created_at: Date;
  }>("SELECT id, name, email, phone, total, currency, status, note, created_at FROM draft_orders ORDER BY created_at DESC LIMIT 100");
}

export async function createDraftOrder(input: {
  email?: string;
  phone?: string;
  customerName?: string;
  city?: string;
  address?: string;
  note?: string;
  lines: { variantId: number; title: string; variantTitle: string; sku: string; price: number; quantity: number }[];
}): Promise<string> {
  const subtotal = input.lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const rows = await sql<{ id: string }>(
    `INSERT INTO draft_orders (email, phone, shipping_address, lines, subtotal, total, note)
     VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $5, $6)
     RETURNING id`,
    [
      input.email || null,
      input.phone || null,
      JSON.stringify({ name: input.customerName || "", city: input.city || "", address1: input.address || "", phone: input.phone || "" }),
      JSON.stringify(input.lines),
      subtotal,
      input.note || "",
    ],
  );
  return String(rows[0].id);
}

export async function convertDraftOrder(id: string, actor: string): Promise<string> {
  const numId = Number(extractNum(id));
  return tx(async (c) => {
    const dRes = await c.query("SELECT * FROM draft_orders WHERE id = $1 FOR UPDATE", [numId]);
    const d = dRes.rows[0];
    if (!d) throw new Error("Draft order not found.");
    if (d.status === "completed" && d.order_id) return String(d.order_id);
    const oRes = await c.query<{ id: string }>(
      `INSERT INTO orders (customer_id, email, phone, shipping_address, lines, subtotal, shipping, discount, total, currency, note, workflow_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'confirmed')
       RETURNING id`,
      [d.customer_id, d.email, d.phone, d.shipping_address, d.lines, d.subtotal, d.shipping, d.discount, d.total, d.currency, d.note],
    );
    const orderId = oRes.rows[0].id;
    await c.query("UPDATE draft_orders SET status = 'completed', order_id = $1, updated_at = now() WHERE id = $2", [orderId, numId]);
    await c.query("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'draft.convert', 'orders', $2)", [actor, String(orderId)]);
    return String(orderId);
  });
}

export async function deleteDraftOrder(id: string): Promise<void> {
  await sql("DELETE FROM draft_orders WHERE id = $1", [Number(extractNum(id))]);
}

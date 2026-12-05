import "server-only";
import { sql } from "@/lib/db";
import { STATUS_SQL } from "./order-workflow";

const TZ = "Asia/Dubai";
const LIVE = `${STATUS_SQL} NOT IN ('cancelled','returned')`;
const LOCAL = `(o.created_at AT TIME ZONE '${TZ}')`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const n = (v: unknown) => Number(v || 0);
const pad = (x: number) => String(x).padStart(2, "0");

export interface PeriodTotals {
  sales: number;
  orders: number;
  delivered: number;
  toCollect: number;
  lostOrders: number;
  lostValue: number;
  itemsSold: number;
  newCustomers: number;
}

export interface PeriodReport extends PeriodTotals {
  year: number;
  month: number | null;
  label: string;
  from: string;
  to: string;
  avgOrder: number;
  prev: PeriodTotals & { label: string };
  rows: { label: string; from: string; to: string; orders: number; sales: number; delivered: number; lost: number }[];
  topProducts: { title: string; qty: number; revenue: number }[];
}

function range(year: number, month: number | null): { from: string; to: string; label: string } {
  if (month) {
    const ny = month === 12 ? year + 1 : year;
    const nm = month === 12 ? 1 : month + 1;
    return { from: `${year}-${pad(month)}-01`, to: `${ny}-${pad(nm)}-01`, label: `${MONTHS_LONG[month - 1]} ${year}` };
  }
  return { from: `${year}-01-01`, to: `${year + 1}-01-01`, label: String(year) };
}

async function totals(from: string, to: string): Promise<PeriodTotals> {
  const inRange = `${LOCAL} >= $1::timestamp AND ${LOCAL} < $2::timestamp`;
  const [r, items, cust] = await Promise.all([
    sql<Record<string, string>>(
      `SELECT COALESCE(sum(o.total) FILTER (WHERE ${LIVE}), 0)::text AS sales,
              count(*) FILTER (WHERE ${LIVE})::text AS orders,
              COALESCE(sum(o.total) FILTER (WHERE ${STATUS_SQL} = 'delivered'), 0)::text AS delivered,
              COALESCE(sum(o.total) FILTER (WHERE ${STATUS_SQL} IN ('confirmed','shipped')), 0)::text AS to_collect,
              count(*) FILTER (WHERE ${STATUS_SQL} IN ('cancelled','returned'))::text AS lost_orders,
              COALESCE(sum(o.total) FILTER (WHERE ${STATUS_SQL} IN ('cancelled','returned')), 0)::text AS lost_value
         FROM orders o WHERE ${inRange}`,
      [from, to],
    ),
    sql<{ items: string }>(
      `SELECT COALESCE(sum((li->>'quantity')::int), 0)::text AS items
         FROM orders o, jsonb_array_elements(COALESCE(o.lines, '[]'::jsonb)) li
        WHERE ${inRange} AND ${LIVE}`,
      [from, to],
    ),
    sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM customers c WHERE (c.created_at AT TIME ZONE '${TZ}') >= $1::timestamp AND (c.created_at AT TIME ZONE '${TZ}') < $2::timestamp`,
      [from, to],
    ),
  ]);
  const a = r[0] ?? {};
  return {
    sales: n(a.sales),
    orders: n(a.orders),
    delivered: n(a.delivered),
    toCollect: n(a.to_collect),
    lostOrders: n(a.lost_orders),
    lostValue: n(a.lost_value),
    itemsSold: n(items[0]?.items),
    newCustomers: n(cust[0]?.n),
  };
}

export async function getPeriodReport(year: number, month: number | null): Promise<PeriodReport> {
  const cur = range(year, month);
  const prevSpec = month ? (month === 1 ? range(year - 1, 12) : range(year, month - 1)) : range(year - 1, null);
  const inRange = `${LOCAL} >= $1::timestamp AND ${LOCAL} < $2::timestamp`;
  const part = month ? "day" : "month";

  const [curTotals, prevTotals, bucketRows, topProducts] = await Promise.all([
    totals(cur.from, cur.to),
    totals(prevSpec.from, prevSpec.to),
    sql<Record<string, string>>(
      `SELECT EXTRACT(${part} FROM ${LOCAL})::int AS k,
              count(*) FILTER (WHERE ${LIVE})::text AS orders,
              COALESCE(sum(o.total) FILTER (WHERE ${LIVE}), 0)::text AS sales,
              COALESCE(sum(o.total) FILTER (WHERE ${STATUS_SQL} = 'delivered'), 0)::text AS delivered,
              count(*) FILTER (WHERE ${STATUS_SQL} IN ('cancelled','returned'))::text AS lost
         FROM orders o WHERE ${inRange} GROUP BY 1 ORDER BY 1`,
      [cur.from, cur.to],
    ),
    sql<{ title: string; qty: string; revenue: string }>(
      `SELECT COALESCE(li->>'title', 'Item') AS title,
              sum(COALESCE((li->>'quantity')::int, 0))::text AS qty,
              sum(COALESCE((li->>'quantity')::int, 0) * COALESCE((li->>'price')::numeric, 0))::text AS revenue
         FROM orders o, jsonb_array_elements(COALESCE(o.lines, '[]'::jsonb)) li
        WHERE ${inRange} AND ${LIVE}
        GROUP BY 1 ORDER BY sum(COALESCE((li->>'quantity')::int, 0)) DESC LIMIT 10`,
      [cur.from, cur.to],
    ),
  ]);

  const byKey = new Map(bucketRows.map((b) => [Number(b.k), b]));
  const rows: PeriodReport["rows"] = [];
  if (month) {
    const days = new Date(year, month, 0).getDate();
    for (let d = 1; d <= days; d++) {
      const b = byKey.get(d);
      rows.push({
        label: `${pad(d)} ${MONTHS[month - 1]}`,
        from: `${year}-${pad(month)}-${pad(d)}`,
        to: `${year}-${pad(month)}-${pad(d)}`,
        orders: n(b?.orders),
        sales: n(b?.sales),
        delivered: n(b?.delivered),
        lost: n(b?.lost),
      });
    }
  } else {
    for (let m = 1; m <= 12; m++) {
      const b = byKey.get(m);
      const r = range(year, m);
      rows.push({
        label: MONTHS_LONG[m - 1],
        from: r.from,
        to: r.to,
        orders: n(b?.orders),
        sales: n(b?.sales),
        delivered: n(b?.delivered),
        lost: n(b?.lost),
      });
    }
  }

  return {
    year,
    month,
    label: cur.label,
    from: cur.from,
    to: cur.to,
    ...curTotals,
    avgOrder: curTotals.orders ? curTotals.sales / curTotals.orders : 0,
    prev: { ...prevTotals, label: prevSpec.label },
    rows,
    topProducts: topProducts.map((p) => ({ title: p.title, qty: n(p.qty), revenue: n(p.revenue) })),
  };
}

export async function periodOrders(from: string, to: string) {
  const rows = await sql<{
    number: number;
    created_at: Date;
    workflow_status: string | null;
    financial_status: string;
    fulfillment_status: string;
    cancelled_at: Date | null;
    shipping_address: Record<string, string> | null;
    email: string | null;
    phone: string | null;
    lines: { title?: string; quantity?: number }[] | null;
    total: string;
  }>(
    `SELECT o.number, o.created_at, o.workflow_status, o.financial_status, o.fulfillment_status, o.cancelled_at,
            o.shipping_address, o.email, o.phone, o.lines, o.total::text
       FROM orders o
      WHERE ${LOCAL} >= $1::timestamp AND ${LOCAL} < $2::timestamp
      ORDER BY o.created_at DESC
      LIMIT 5000`,
    [from, to],
  );
  return rows.map((r) => {
    const sa = r.shipping_address ?? {};
    const lines = Array.isArray(r.lines) ? r.lines : [];
    const status =
      r.workflow_status ||
      (r.cancelled_at ? "cancelled" : r.financial_status === "refunded" ? "returned" : r.fulfillment_status === "fulfilled" ? "delivered" : "new");
    return {
      name: `#${r.number}`,
      createdAt: r.created_at.toISOString(),
      status,
      customer: sa.name || r.email || "Guest",
      phone: r.phone || sa.phone || "",
      city: sa.city || "",
      items: lines.reduce((s, l) => s + Number(l.quantity || 1), 0),
      products: lines.map((l) => `${l.title || "Item"} x${l.quantity || 1}`).join("; "),
      total: Number(r.total || 0).toFixed(2),
    };
  });
}

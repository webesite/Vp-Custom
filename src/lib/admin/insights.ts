import "server-only";
import { sql } from "@/lib/db";
import { listOrders, STATUS_SQL, type OrderListItem } from "./order-workflow";

const TZ = "Asia/Dubai";
const LIVE = `${STATUS_SQL} NOT IN ('cancelled','returned')`;
const LOCAL = (col: string) => `(${col} AT TIME ZONE '${TZ}')`;
const n = (v: unknown) => Number(v || 0);

export interface Insights {
  year: number;
  years: number[];
  today: { orders: number; revenue: number; newCustomers: number; pending: number };
  finance: {
    yearSales: number;
    yearOrders: number;
    monthSales: number;
    lastMonthSales: number;
    monthOrders: number;
    lastMonthOrders: number;
    delivered: number;
    toCollect: number;
    avgOrder: number;
  };
  ops: {
    liveProducts: number;
    draftProducts: number;
    collections: number;
    customers: number;
    totalOrders: number;
    delivered: number;
    shipped: number;
    cancelled: number;
    outOfStock: number;
    lowStock: number;
  };
  statusCounts: Record<string, number>;
  months: { month: number; open: number; delivered: number; lost: number; sales: number; customers: number }[];
  recent: OrderListItem[];
  bestSellers: { id: string; numericId: string; handle: string; title: string; image: string; sold: number; revenue: number; price: number; collection: string }[];
  topCollections: { id: string; numericId: string; title: string; image: string; products: number; sold: number }[];
  lowStock: { numericId: string; handle: string; title: string; stock: number; image: string }[];
}

export async function getInsights(requestedYear?: number): Promise<Insights> {
  const nowYear = Number(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric" }).format(new Date()));
  const year = requestedYear && requestedYear >= 2020 && requestedYear <= nowYear + 1 ? requestedYear : nowYear;

  const [
    yearRows,
    todayRows,
    financeRows,
    opsRows,
    stockRows,
    monthRows,
    custMonthRows,
    recentRes,
    bestRows,
    colRows,
    lowStockRows,
  ] = await Promise.all([
    sql<{ y: number }>(`SELECT DISTINCT EXTRACT(YEAR FROM ${LOCAL("created_at")})::int AS y FROM orders ORDER BY y DESC`).catch(() => []),
    sql<{ orders: string; revenue: string; pending: string; new_cust: string }>(
      `SELECT
        (SELECT count(*)::text FROM orders o WHERE ${LOCAL("o.created_at")}::date = ${LOCAL("now()")}::date AND ${LIVE}) AS orders,
        (SELECT COALESCE(sum(o.total), 0)::text FROM orders o WHERE ${LOCAL("o.created_at")}::date = ${LOCAL("now()")}::date AND ${LIVE}) AS revenue,
        (SELECT count(*)::text FROM orders o WHERE ${STATUS_SQL} = 'new') AS pending,
        (SELECT count(*)::text FROM customers c WHERE ${LOCAL("c.created_at")}::date = ${LOCAL("now()")}::date) AS new_cust`,
    ),
    sql<{
      year_sales: string;
      year_orders: string;
      month_sales: string;
      last_month_sales: string;
      month_orders: string;
      last_month_orders: string;
      delivered: string;
      to_collect: string;
    }>(
      `SELECT
        COALESCE(sum(o.total) FILTER (WHERE EXTRACT(YEAR FROM ${LOCAL("o.created_at")}) = $1 AND ${LIVE}), 0)::text AS year_sales,
        count(*) FILTER (WHERE EXTRACT(YEAR FROM ${LOCAL("o.created_at")}) = $1 AND ${LIVE})::text AS year_orders,
        COALESCE(sum(o.total) FILTER (WHERE date_trunc('month', ${LOCAL("o.created_at")}) = date_trunc('month', ${LOCAL("now()")}) AND ${LIVE}), 0)::text AS month_sales,
        COALESCE(sum(o.total) FILTER (WHERE date_trunc('month', ${LOCAL("o.created_at")}) = date_trunc('month', ${LOCAL("now()")} - interval '1 month') AND ${LIVE}), 0)::text AS last_month_sales,
        count(*) FILTER (WHERE date_trunc('month', ${LOCAL("o.created_at")}) = date_trunc('month', ${LOCAL("now()")}) AND ${LIVE})::text AS month_orders,
        count(*) FILTER (WHERE date_trunc('month', ${LOCAL("o.created_at")}) = date_trunc('month', ${LOCAL("now()")} - interval '1 month') AND ${LIVE})::text AS last_month_orders,
        COALESCE(sum(o.total) FILTER (WHERE EXTRACT(YEAR FROM ${LOCAL("o.created_at")}) = $1 AND ${STATUS_SQL} = 'delivered'), 0)::text AS delivered,
        COALESCE(sum(o.total) FILTER (WHERE ${STATUS_SQL} IN ('confirmed','shipped')), 0)::text AS to_collect
       FROM orders o`,
      [year],
    ),
    sql<{ live_p: string; draft_p: string; cols: string; custs: string }>(
      `SELECT
        (SELECT count(*)::text FROM products WHERE status = 'active') AS live_p,
        (SELECT count(*)::text FROM products WHERE status = 'draft') AS draft_p,
        (SELECT count(*)::text FROM collections) AS cols,
        (SELECT count(*)::text FROM customers) AS custs`,
    ),
    sql<{ oos: string; low: string }>(
      `WITH p_stock AS (
         SELECT p.id, COALESCE(sum(v.inventory_qty), 0) AS qty
           FROM products p LEFT JOIN variants v ON v.product_id = p.id
          WHERE p.status = 'active'
          GROUP BY p.id
       )
       SELECT count(*) FILTER (WHERE qty <= 0)::text AS oos,
              count(*) FILTER (WHERE qty BETWEEN 1 AND 5)::text AS low
         FROM p_stock`,
    ),
    sql<{ m: number; open: string; delivered: string; lost: string; sales: string }>(
      `SELECT EXTRACT(MONTH FROM ${LOCAL("o.created_at")})::int AS m,
              count(*) FILTER (WHERE ${STATUS_SQL} IN ('new','confirmed','shipped'))::text AS open,
              count(*) FILTER (WHERE ${STATUS_SQL} = 'delivered')::text AS delivered,
              count(*) FILTER (WHERE ${STATUS_SQL} IN ('cancelled','returned'))::text AS lost,
              COALESCE(sum(o.total) FILTER (WHERE ${LIVE}), 0)::text AS sales
         FROM orders o
        WHERE EXTRACT(YEAR FROM ${LOCAL("o.created_at")}) = $1
        GROUP BY 1`,
      [year],
    ),
    sql<{ m: number; n: string }>(
      `SELECT EXTRACT(MONTH FROM ${LOCAL("c.created_at")})::int AS m, count(*)::text AS n
         FROM customers c
        WHERE EXTRACT(YEAR FROM ${LOCAL("c.created_at")}) = $1
        GROUP BY 1`,
      [year],
    ),
    listOrders({ limit: 8 }),
    sql<{ id: string; handle: string; title: string; image: string; sold: string; revenue: string; price: string; collection: string }>(
      `WITH sold AS (
         SELECT regexp_replace(COALESCE(li->>'productId',''), '^.*\\/', '') AS pid,
                sum(COALESCE((li->>'quantity')::int, 0)) AS qty,
                sum(COALESCE((li->>'quantity')::int, 0) * COALESCE((li->>'price')::numeric, 0)) AS rev
           FROM orders o, jsonb_array_elements(COALESCE(o.lines, '[]'::jsonb)) li
          WHERE ${LIVE} AND COALESCE(li->>'productId','') <> ''
          GROUP BY 1
       )
       SELECT p.id::text, p.handle, p.title,
              COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image,
              s.qty::text AS sold, s.rev::text AS revenue,
              COALESCE((SELECT min(v.price) FROM variants v WHERE v.product_id = p.id), 0)::text AS price,
              COALESCE((SELECT c.title FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = p.id ORDER BY cp.position LIMIT 1), '') AS collection
         FROM sold s
         JOIN products p ON p.id::text = s.pid
        ORDER BY s.qty DESC
        LIMIT 8`,
    ).catch(() => []),
    sql<{ id: string; title: string; image: string; products: string }>(
      `SELECT c.id::text, c.title,
              COALESCE('/media/' || f.filename, '') AS image,
              count(cp.product_id)::text AS products
         FROM collections c
         LEFT JOIN files f ON f.id = c.image_file_id
         LEFT JOIN collection_products cp ON cp.collection_id = c.id
        GROUP BY c.id, f.filename
        ORDER BY count(cp.product_id) DESC
        LIMIT 6`,
    ),
    sql<{ id: string; handle: string; title: string; stock: string; image: string }>(
      `SELECT p.id::text AS id, p.handle, p.title,
              COALESCE(sum(v.inventory_qty), 0)::text AS stock,
              COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
         FROM products p
         LEFT JOIN variants v ON v.product_id = p.id
        WHERE p.status = 'active'
        GROUP BY p.id
       HAVING COALESCE(sum(v.inventory_qty), 0) <= 5
        ORDER BY COALESCE(sum(v.inventory_qty), 0) ASC, p.id DESC
        LIMIT 8`,
    ),
  ]);

  const t = todayRows[0] ?? { orders: "0", revenue: "0", pending: "0", new_cust: "0" };
  const f = financeRows[0] ?? {};
  const o = opsRows[0] ?? {};
  const st = stockRows[0] ?? { oos: "0", low: "0" };
  const sc = recentRes.counts;

  const years = [...new Set([nowYear, ...yearRows.map((r) => r.y)])].sort((a, b) => b - a);
  const byM = new Map(monthRows.map((r) => [r.m, r]));
  const cByM = new Map(custMonthRows.map((r) => [r.m, n(r.n)]));
  const months = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const r = byM.get(m);
    return {
      month: m,
      open: n(r?.open),
      delivered: n(r?.delivered),
      lost: n(r?.lost),
      sales: n(r?.sales),
      customers: cByM.get(m) ?? 0,
    };
  });

  const yearOrders = n(f.year_orders);
  const yearSales = n(f.year_sales);

  return {
    year,
    years,
    today: { orders: n(t.orders), revenue: n(t.revenue), newCustomers: n(t.new_cust), pending: n(t.pending) },
    finance: {
      yearSales,
      yearOrders,
      monthSales: n(f.month_sales),
      lastMonthSales: n(f.last_month_sales),
      monthOrders: n(f.month_orders),
      lastMonthOrders: n(f.last_month_orders),
      delivered: n(f.delivered),
      toCollect: n(f.to_collect),
      avgOrder: yearOrders ? yearSales / yearOrders : 0,
    },
    ops: {
      liveProducts: n(o.live_p),
      draftProducts: n(o.draft_p),
      collections: n(o.cols),
      customers: n(o.custs),
      totalOrders: sc.all ?? 0,
      delivered: sc.delivered ?? 0,
      shipped: sc.shipped ?? 0,
      cancelled: (sc.cancelled ?? 0) + (sc.returned ?? 0),
      outOfStock: n(st.oos),
      lowStock: n(st.low),
    },
    statusCounts: sc,
    months,
    recent: recentRes.orders,
    bestSellers: bestRows.map((r) => ({
      id: r.id,
      numericId: r.id,
      handle: r.handle,
      title: r.title,
      image: r.image,
      sold: n(r.sold),
      revenue: n(r.revenue),
      price: n(r.price),
      collection: r.collection,
    })),
    topCollections: colRows.map((r) => ({
      id: r.id,
      numericId: r.id,
      title: r.title,
      image: r.image,
      products: n(r.products),
      sold: 0,
    })),
    lowStock: lowStockRows.map((r) => ({
      numericId: r.id,
      handle: r.handle,
      title: r.title,
      stock: n(r.stock),
      image: r.image,
    })),
  };
}

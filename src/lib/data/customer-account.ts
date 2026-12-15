import "server-only";
import { sql } from "@/lib/db";
import { STATUS_SQL } from "@/lib/admin/order-workflow";
import type { OrderLine, OrderView } from "./orders";

/** Orders belong to a mobile when the order phone (or its shipping phone) ends in those 9 digits. */
const MOBILE_MATCH = `(right(regexp_replace(coalesce(o.phone, ''), '\\D', '', 'g'), 9) = $1
  OR right(regexp_replace(coalesce(o.shipping_address->>'phone', ''), '\\D', '', 'g'), 9) = $1)`;

export async function orderMatchesMobile(mobile: string, orderNumber: number): Promise<boolean> {
  const r = await sql(`SELECT 1 FROM orders o WHERE o.number = $2 AND ${MOBILE_MATCH} LIMIT 1`, [mobile, orderNumber]);
  return r.length > 0;
}

export type AccountOrder = {
  number: number; token: string; createdAt: string; total: number; status: string; itemCount: number;
  lines: Pick<OrderLine, "title" | "variantTitle" | "quantity" | "image" | "handle">[];
};
export type AccountView = { name: string; orders: AccountOrder[]; addresses: OrderView["address"][] };

export async function getAccount(mobile: string): Promise<AccountView> {
  const rows = await sql<{ number: number; token: string; created_at: Date; total: string; status: string; lines: OrderLine[]; shipping_address: OrderView["address"] }>(
    `SELECT o.number, o.token, o.created_at, o.total, ${STATUS_SQL} AS status, o.lines, o.shipping_address
       FROM orders o WHERE ${MOBILE_MATCH} ORDER BY o.created_at DESC LIMIT 50`,
    [mobile],
  );
  const seen = new Set<string>();
  const addresses: OrderView["address"][] = [];
  for (const r of rows) {
    const a = r.shipping_address;
    if (!a?.address1) continue;
    const key = `${a.address1}|${a.city}|${a.province}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    addresses.push(a);
    if (addresses.length === 2) break;
  }
  return {
    name: rows[0]?.shipping_address?.name?.split(" ")[0] ?? "",
    addresses,
    orders: rows.map((r) => ({
      number: r.number,
      token: r.token,
      createdAt: r.created_at.toISOString(),
      total: Number(r.total),
      status: r.status,
      itemCount: (r.lines ?? []).reduce((n, l) => n + (l.quantity || 0), 0),
      lines: (r.lines ?? []).map((l) => ({ title: l.title, variantTitle: l.variantTitle, quantity: l.quantity, image: l.image, handle: l.handle })),
    })),
  };
}

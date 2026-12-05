"use server";

import { currentAdmin } from "@/lib/admin/auth";
import { can } from "@/lib/admin/staff";
import { sql } from "@/lib/db";
import { like } from "@/lib/admin/common";

export interface QuickHit {
  kind: "order" | "product" | "customer" | "category";
  title: string;
  sub: string;
  href: string;
}

export async function quickSearch(q: string): Promise<QuickHit[]> {
  const me = await currentAdmin();
  if (!me) return [];
  const seeOrders = can(me, "orders.view");
  const seeCatalog = can(me, "catalog");
  const seeCustomers = can(me, "customers.view");
  const term = String(q || "").trim().slice(0, 80);
  if (term.length < 2) return [];
  const pattern = like(term);
  const digits = term.replace(/\D/g, "").replace(/^(00971|971|0)/, "");

  const [orders, products, customers, cols] = await Promise.all([
    sql<{ id: string; number: number; who: string | null; total: string }>(
      `SELECT o.id::text, o.number, COALESCE(o.shipping_address->>'name', o.email) AS who, o.total::text AS total
         FROM orders o
        WHERE CAST(o.number AS text) ILIKE $1 OR COALESCE(o.phone,'') ILIKE $1 OR COALESCE(o.email,'') ILIKE $1 OR o.shipping_address::text ILIKE $1
              OR ($2 <> '' AND length($2) >= 3 AND regexp_replace(COALESCE(o.phone,'') || ' ' || COALESCE(o.shipping_address->>'phone',''), '\\D', '', 'g') LIKE '%' || $2 || '%')
        ORDER BY o.created_at DESC LIMIT 5`,
      [pattern, digits],
    ),
    sql<{ id: string; title: string; status: string }>(
      "SELECT id::text, title, status FROM products WHERE title ILIKE $1 OR handle ILIKE $1 OR vendor ILIKE $1 ORDER BY (status = 'active') DESC, lower(title) LIMIT 5",
      [pattern],
    ),
    sql<{ id: string; name: string | null; email: string | null; phone: string | null }>(
      `SELECT id::text, concat_ws(' ', NULLIF(first_name,''), NULLIF(last_name,'')) AS name, email, phone
         FROM customers
        WHERE COALESCE(email,'') ILIKE $1 OR COALESCE(phone,'') ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1
              OR ($2 <> '' AND length($2) >= 3 AND regexp_replace(COALESCE(phone,''), '\\D', '', 'g') LIKE '%' || $2 || '%')
        LIMIT 5`,
      [pattern, digits],
    ),
    sql<{ id: string; title: string }>(
      "SELECT id::text, title FROM collections WHERE title ILIKE $1 OR handle ILIKE $1 ORDER BY lower(title) LIMIT 5",
      [pattern],
    ),
  ]);

  return [
    ...(seeOrders ? orders : []).map(
      (o): QuickHit => ({
        kind: "order",
        title: `Order #${o.number}`,
        sub: `${o.who || "Guest"} · AED ${Number(o.total).toFixed(2)}`,
        href: `/admin/orders/${o.id}`,
      }),
    ),
    ...(seeCatalog ? products : []).map(
      (p): QuickHit => ({
        kind: "product",
        title: p.title,
        sub: p.status === "active" ? "Product · live" : `Product · ${p.status}`,
        href: `/admin/products/${p.id}`,
      }),
    ),
    ...(seeCustomers ? customers : []).map(
      (c): QuickHit => ({
        kind: "customer",
        title: c.name?.trim() || c.email || "Customer",
        sub: [c.phone, c.email].filter(Boolean).join(" · ") || "Customer",
        href: `/admin/customers/${c.id}`,
      }),
    ),
    ...(seeCatalog ? cols : []).map(
      (c): QuickHit => ({
        kind: "category",
        title: c.title,
        sub: "Category",
        href: `/admin/collections/${c.id}`,
      }),
    ),
  ];
}

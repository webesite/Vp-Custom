import "server-only";
import { tx, sql } from "@/lib/db";
import { getCart, maxQty } from "./cart";
import { getCheckoutSettings } from "./shop";
import { sendOrderEmails, resolveSiteOrigin } from "@/lib/admin/order-emails";

export const EMIRATES = ["Abu Dhabi", "Ajman", "Dubai", "Fujairah", "Ras Al Khaimah", "Sharjah", "Umm Al Quwain"] as const;

export type CheckoutInput = {
  name: string;
  phone: string;
  email: string;
  emirate: string;
  city: string;
  address1: string;
  address2: string;
  note: string;
};

export type OrderLine = { variantId: number; productId: number; handle: string; title: string; variantTitle: string; sku: string; quantity: number; price: number; image: string | null; attributes: { key: string; value: string }[] };

export class CheckoutError extends Error {}

/** Shipping for a subtotal (admin → Settings → Checkout). */
export function shippingFor(subtotal: number, s: { shippingFee: number; freeShippingOver: number }) {
  if (s.freeShippingOver > 0 && subtotal >= s.freeShippingOver) return 0;
  return Math.max(0, s.shippingFee);
}

/**
 * Turns a cart into a cash-on-delivery order in one transaction:
 * locks the variants, re-checks stock, decrements inventory, upserts the customer.
 */
export async function placeOrder(cartId: string, input: CheckoutInput): Promise<{ number: number; token: string }> {
  const cart = await getCart(cartId);
  if (!cart || !cart.lines.length) throw new CheckoutError("Your cart is empty.");
  const settings = await getCheckoutSettings();
  if (settings.minOrder > 0 && cart.subtotal < settings.minOrder) throw new CheckoutError(`The minimum order is ${settings.minOrder.toFixed(2)}.`);
  const siteOrigin = await resolveSiteOrigin();

  return tx(async (c) => {
    const ids = [...new Set(cart.lines.map((l) => l.variantId))];
    const { rows: vs } = await c.query<{ id: string; price: string; inventory_qty: number; inventory_policy: string; track_inventory: boolean }>(
      "SELECT id, price, inventory_qty, inventory_policy, track_inventory FROM variants WHERE id = ANY($1::bigint[]) ORDER BY id FOR UPDATE",
      [ids],
    );
    const byId = new Map(vs.map((v) => [Number(v.id), v]));
    for (const id of ids) {
      const v = byId.get(id);
      const line = cart.lines.find((l) => l.variantId === id)!;
      if (!v) throw new CheckoutError(`${line.productTitle} is no longer available.`);
      const want = cart.lines.filter((l) => l.variantId === id).reduce((s, l) => s + l.quantity, 0);
      const max = maxQty({ track: v.track_inventory, policy: v.inventory_policy, qty: v.inventory_qty });
      if (max != null && want > max) throw new CheckoutError(max === 0 ? `${line.productTitle} is sold out.` : `Only ${max} of ${line.productTitle} left in stock.`);
      if (Number(v.price) !== line.price) throw new CheckoutError(`The price of ${line.productTitle} changed. Please review your cart.`);
    }
    for (const id of ids) {
      const v = byId.get(id)!;
      if (!v.track_inventory) continue;
      const want = cart.lines.filter((l) => l.variantId === id).reduce((s, l) => s + l.quantity, 0);
      await c.query("UPDATE variants SET inventory_qty = inventory_qty - $2 WHERE id = $1", [id, want]);
    }

    const email = input.email.trim().toLowerCase() || null;
    const phone = input.phone.trim();
    const [first, ...rest] = input.name.trim().split(/\s+/);
    const address = {
      name: input.name.trim(), first_name: first ?? "", last_name: rest.join(" "), phone,
      address1: input.address1.trim(), address2: input.address2.trim(), city: input.city.trim(), province: input.emirate, country: "United Arab Emirates", country_code: "AE",
    };
    let customerId: number | null = null;
    const found = await c.query<{ id: string; addresses: unknown[] }>(
      `SELECT id, addresses FROM customers WHERE ($1::text IS NOT NULL AND lower(email) = $1) OR phone = $2 ORDER BY ($1::text IS NOT NULL AND lower(email) = $1) DESC LIMIT 1`,
      [email, phone],
    );
    if (found.rows[0]) {
      customerId = Number(found.rows[0].id);
      const known = (found.rows[0].addresses ?? []) as typeof address[];
      const same = known.some((a) => a.address1 === address.address1 && a.city === address.city && a.province === address.province);
      await c.query(
        `UPDATE customers SET phone = coalesce(phone, $2), email = coalesce(email, $3), addresses = CASE WHEN $4 THEN addresses ELSE addresses || $5::jsonb END, updated_at = now() WHERE id = $1`,
        [customerId, phone, email, same, JSON.stringify([address])],
      );
    } else {
      const r = await c.query<{ id: string }>(
        "INSERT INTO customers (first_name, last_name, email, phone, addresses) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [address.first_name, address.last_name, email, phone, JSON.stringify([address])],
      );
      customerId = Number(r.rows[0].id);
    }

    const lines: OrderLine[] = cart.lines.map((l) => ({
      variantId: l.variantId, productId: l.productId, handle: l.productHandle, title: l.productTitle, variantTitle: l.variantTitle,
      sku: l.sku, quantity: l.quantity, price: l.price, image: l.image, attributes: l.attributes,
    }));
    const subtotal = cart.subtotal;
    const shipping = shippingFor(subtotal, settings);
    const total = Math.round((subtotal + shipping) * 100) / 100;
    const r = await c.query<{ id: string; number: number; token: string }>(
      `INSERT INTO orders (customer_id, email, phone, shipping_address, lines, subtotal, shipping, total, currency, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id, number, token`,
      [customerId, email, phone, JSON.stringify(address), JSON.stringify(lines), subtotal, shipping, total, cart.currency, input.note.trim().slice(0, 2000)],
    );
    await c.query("DELETE FROM carts WHERE id = $1", [cartId]);
    await c.query("INSERT INTO audit_log (action, entity, entity_id, detail) VALUES ('order.created', 'order', $1, $2)", [r.rows[0].id, JSON.stringify({ number: r.rows[0].number, total })]);
    return {
      number: r.rows[0].number,
      token: r.rows[0].token,
      _notify: {
        orderId: r.rows[0].id,
        orderToken: r.rows[0].token,
        orderName: `#${r.rows[0].number}`,
        createdAt: new Date().toISOString(),
        customerName: address.name,
        customerEmail: email,
        phone,
        currency: cart.currency,
        subtotal,
        shipping,
        totalAmount: total,
        total: `${cart.currency} ${total.toFixed(2)}`,
        status: "New",
        address: [address.address1, address.address2, address.city, address.province].filter(Boolean).join(", "),
        addressLines: [address.name, phone, address.address1, address.address2, address.city, address.province, address.country].filter(Boolean),
        paymentMethod: "Cash on delivery",
        note: input.note.trim() || "Payment: Cash on delivery (COD)",
        items: lines.map((l) => ({
          title: l.title,
          variant: l.variantTitle || "",
          quantity: l.quantity,
          unitPrice: l.price,
          lineTotal: l.price * l.quantity,
          image: l.image,
        })),
        siteOrigin,
      },
    };
  }).then(async (res) => {
    await sendOrderEmails(["order_received", "staff_new_order"], res._notify);
    return { number: res.number, token: res.token };
  });
}

export type OrderView = {
  number: number; createdAt: string; email: string | null; phone: string | null; total: number; subtotal: number; shipping: number; currency: string;
  address: { name: string; phone: string; address1: string; address2: string; city: string; province: string; country: string };
  lines: OrderLine[]; note: string; cancelled: boolean; fulfillment: string;
};

export async function getOrderByToken(token: string): Promise<OrderView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const r = (await sql<{ number: number; created_at: Date; email: string | null; phone: string | null; total: string; subtotal: string; shipping: string; currency: string; shipping_address: OrderView["address"]; lines: OrderLine[]; note: string; cancelled_at: Date | null; fulfillment_status: string }>(
    "SELECT number, created_at, email, phone, total, subtotal, shipping, currency, shipping_address, lines, note, cancelled_at, fulfillment_status FROM orders WHERE token = $1",
    [token],
  ))[0];
  if (!r) return null;
  return {
    number: r.number, createdAt: r.created_at.toISOString(), email: r.email, phone: r.phone, total: Number(r.total), subtotal: Number(r.subtotal), shipping: Number(r.shipping),
    currency: r.currency, address: r.shipping_address, lines: r.lines, note: r.note, cancelled: Boolean(r.cancelled_at), fulfillment: r.fulfillment_status,
  };
}

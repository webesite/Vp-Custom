import "server-only";
import { randomUUID } from "crypto";
import { sql, gid, parseGid } from "@/lib/db";
import { mediaUrl } from "./media";
import { getShop } from "./shop";

/** Server-side cart (carts table; the vp_cart cookie holds its id). Checkout = /checkout (cash on delivery). */

export type CartLine = {
  id: string;
  quantity: number;
  merchandiseId: string;
  productTitle: string;
  productHandle: string;
  variantTitle: string;
  image: string | null;
  /** Liquid item.image.alt (falls back to the product title). */
  imageAlt: string;
  imageWidth: number | null;
  imageHeight: number | null;
  /** Liquid item.final_line_price (after line discounts). */
  lineTotal: number;
  /** Liquid item.original_line_price. */
  originalLineTotal: number;
  /** Liquid item.url (/products/handle?variant=id). */
  url: string;
  options: { name: string; value: string }[];
  /** product.has_only_default_variant */
  defaultVariantOnly: boolean;
  attributes: { key: string; value: string }[];
  /** Internal ids (orders). */
  variantId: number;
  productId: number;
  sku: string;
  price: number;
};
export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: number;
  total: number;
  currency: string;
  note: string;
  lines: CartLine[];
};

export type LineInput = { merchandiseId: string; quantity: number; attributes?: { key: string; value: string }[] };
type StoredLine = { id: string; variantId: number; quantity: number; attributes: { key: string; value: string }[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_LINES = 100;
const MAX_QTY = 999;

type VariantInfo = {
  id: string; product_id: string; title: string; sku: string; price: string; compare: string | null; qty: number; policy: string; track: boolean;
  option1: string | null; option2: string | null; option3: string | null; handle: string; product_title: string;
  options: string[] | null; filename: string | null; alt: string | null; width: number | null; height: number | null;
};

async function variantInfo(ids: number[]): Promise<Map<number, VariantInfo>> {
  if (!ids.length) return new Map();
  const rows = await sql<VariantInfo>(
    `SELECT v.id, v.product_id, v.title, v.sku, v.price, v.compare_at_price AS compare, v.inventory_qty AS qty, v.inventory_policy AS policy, v.track_inventory AS track,
            v.option1, v.option2, v.option3, p.handle, p.title AS product_title,
            (SELECT array_agg(o.name ORDER BY o.position) FROM product_options o WHERE o.product_id = p.id) AS options,
            f.filename, coalesce(vi.alt, f.alt) AS alt, f.width, f.height
       FROM variants v JOIN products p ON p.id = v.product_id
       LEFT JOIN LATERAL (
         SELECT pi.file_id, pi.alt FROM product_images pi WHERE pi.id = v.image_id
         UNION ALL SELECT pi.file_id, pi.alt FROM (SELECT * FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) pi
         LIMIT 1) vi ON true
       LEFT JOIN files f ON f.id = vi.file_id
      WHERE v.id = ANY($1::bigint[]) AND p.status = 'active' AND p.published_at IS NOT NULL AND p.published_at <= now()`,
    [ids],
  );
  return new Map(rows.map((r) => [Number(r.id), r]));
}

/** Most of a variant that can be in a cart (null = unlimited). */
export const maxQty = (v: Pick<VariantInfo, "track" | "policy" | "qty">) => (!v.track || v.policy === "continue" ? null : Math.max(0, v.qty));

async function build(id: string, stored: StoredLine[], note: string): Promise<Cart> {
  const info = await variantInfo(stored.map((l) => l.variantId));
  const shop = await getShop();
  const lines: CartLine[] = [];
  for (const l of stored) {
    const v = info.get(l.variantId);
    if (!v) continue; // product removed or hidden since it was added
    const price = Number(v.price);
    const total = Math.round(price * l.quantity * 100) / 100;
    const opts = [v.option1, v.option2, v.option3];
    lines.push({
      id: l.id,
      quantity: l.quantity,
      merchandiseId: gid("ProductVariant", v.id),
      productTitle: v.product_title,
      productHandle: v.handle,
      variantTitle: v.title,
      image: v.filename ? mediaUrl(v.filename) : null,
      imageAlt: v.alt || v.product_title,
      imageWidth: v.width,
      imageHeight: v.height,
      lineTotal: total,
      originalLineTotal: total,
      url: `/products/${v.handle}?variant=${v.id}`,
      options: (v.options ?? ["Title"]).map((name, i) => ({ name, value: opts[i] ?? "" })).filter((o) => o.value),
      defaultVariantOnly: v.title === "Default Title",
      attributes: l.attributes ?? [],
      variantId: Number(v.id),
      productId: Number(v.product_id),
      sku: v.sku,
      price,
    });
  }
  const subtotal = Math.round(lines.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;
  return {
    id,
    checkoutUrl: "/checkout",
    totalQuantity: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal,
    total: subtotal,
    currency: shop.currency,
    note,
    lines,
  };
}

async function load(id: string): Promise<{ lines: StoredLine[]; note: string } | null> {
  if (!UUID.test(id)) return null;
  const rows = await sql<{ lines: StoredLine[]; note: string }>("SELECT lines, note FROM carts WHERE id = $1", [id]);
  return rows[0] ?? null;
}

async function save(id: string, lines: StoredLine[], note: string): Promise<Cart> {
  await sql(
    `INSERT INTO carts (id, lines, note) VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET lines = EXCLUDED.lines, note = EXCLUDED.note, updated_at = now()`,
    [id, JSON.stringify(lines), note],
  );
  return build(id, lines, note);
}

export async function getCart(id: string): Promise<Cart | null> {
  const c = await load(id);
  return c ? build(id, c.lines, c.note) : null;
}

const sameAttrs = (a: StoredLine["attributes"], b: StoredLine["attributes"]) => JSON.stringify(a ?? []) === JSON.stringify(b ?? []);

/** Adds lines, merging same variant + attributes; quantities are capped at stock like Shopify. */
async function addTo(lines: StoredLine[], input: LineInput[]): Promise<StoredLine[]> {
  const ids = input.map((l) => parseGid(l.merchandiseId, "ProductVariant")).filter((n): n is number => n != null);
  const info = await variantInfo(ids);
  const out = lines.map((l) => ({ ...l }));
  for (const l of input) {
    const vid = parseGid(l.merchandiseId, "ProductVariant");
    const v = vid != null ? info.get(vid) : undefined;
    if (!v) throw new Error("This product is no longer available.");
    const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(l.quantity)));
    const attrs = (l.attributes ?? []).slice(0, 20).map((a) => ({ key: String(a.key).slice(0, 100), value: String(a.value).slice(0, 500) }));
    const existing = out.find((x) => x.variantId === vid && sameAttrs(x.attributes, attrs));
    const inCart = out.filter((x) => x.variantId === vid).reduce((s, x) => s + x.quantity, 0);
    const max = maxQty(v);
    if (max != null && inCart + qty > max) {
      if (max - inCart <= 0) throw new Error(max === 0 ? `${v.product_title} is sold out.` : `You can't add more ${v.product_title} to the cart.`);
      throw new Error(`You can only add ${max} ${v.product_title} to the cart.`);
    }
    if (existing) existing.quantity = Math.min(MAX_QTY, existing.quantity + qty);
    else out.push({ id: randomUUID(), variantId: vid!, quantity: qty, attributes: attrs });
  }
  if (out.length > MAX_LINES) throw new Error("Your cart is full.");
  return out;
}

export async function createCart(lines: LineInput[]): Promise<Cart> {
  return save(randomUUID(), await addTo([], lines), "");
}

export async function addLines(cartId: string, lines: LineInput[]): Promise<Cart> {
  const c = await load(cartId);
  if (!c) return createCart(lines);
  return save(cartId, await addTo(c.lines, lines), c.note);
}

export async function updateLines(cartId: string, updates: { id: string; quantity: number }[]): Promise<Cart | null> {
  const c = await load(cartId);
  if (!c) return null;
  const info = await variantInfo(c.lines.map((l) => l.variantId));
  let lines = c.lines.map((l) => ({ ...l }));
  for (const u of updates) {
    const line = lines.find((l) => l.id === u.id);
    if (!line) continue;
    let q = Math.min(MAX_QTY, Math.max(0, Math.floor(u.quantity)));
    const v = info.get(line.variantId);
    const max = v ? maxQty(v) : 0;
    if (max != null) {
      const others = lines.filter((l) => l.variantId === line.variantId && l.id !== line.id).reduce((s, l) => s + l.quantity, 0);
      q = Math.min(q, Math.max(0, max - others));
    }
    line.quantity = q;
  }
  lines = lines.filter((l) => l.quantity > 0);
  return save(cartId, lines, c.note);
}

export async function removeLines(cartId: string, lineIds: string[]): Promise<Cart | null> {
  const c = await load(cartId);
  if (!c) return null;
  return save(cartId, c.lines.filter((l) => !lineIds.includes(l.id)), c.note);
}

export async function updateNote(cartId: string, note: string): Promise<Cart | null> {
  const c = await load(cartId);
  if (!c) return null;
  return save(cartId, c.lines, note);
}

export async function clearCart(cartId: string): Promise<void> {
  if (UUID.test(cartId)) await sql("DELETE FROM carts WHERE id = $1", [cartId]);
}

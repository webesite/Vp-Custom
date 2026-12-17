import "server-only";
import { sql } from "@/lib/db";
import { getCampaign, listCampaigns, type CampaignRow } from "@/lib/admin/marketing";

export type Audience =
  | { type: "all" }
  | { type: "buyers" }
  | { type: "repeat" }
  | { type: "no_orders" }
  | { type: "city"; city: string }
  | { type: "brand"; brand: string }
  | { type: "inactive"; days: number };

export interface MarketingSettings {
  enabled: boolean;
  providerApproved: boolean;
  dailyLimit: number;
}

export interface CampaignStats {
  total: number;
  sent: number;
  queued: number;
  opened: number;
  clicked: number;
}

export interface CampaignFull {
  id: number;
  name: string;
  subject: string;
  preheader: string;
  body: string;
  products: string[];
  buttonText: string;
  buttonUrl: string;
  audience: Audience;
  status: string;
  scheduledAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
}

export interface ProductCard {
  id: string;
  title: string;
  image: string;
  price: number;
}

export function cleanAudience(input: unknown): Audience {
  const a = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const t = String(a.type || "all");
  if (t === "buyers" || t === "repeat" || t === "no_orders") return { type: t };
  if (t === "city") return { type: "city", city: String(a.city || "").slice(0, 80) };
  if (t === "brand") return { type: "brand", brand: String(a.brand || "").slice(0, 80) };
  if (t === "inactive") return { type: "inactive", days: Math.max(7, Number(a.days) || 60) };
  return { type: "all" };
}

export function parseAudience(raw: string): Audience {
  if (!raw || raw === "all") return { type: "all" };
  try {
    return cleanAudience(JSON.parse(raw));
  } catch {
    return { type: "all" };
  }
}

export async function getMarketingSettings(): Promise<MarketingSettings> {
  const rows = await sql<{ value: Partial<MarketingSettings> }>("SELECT value FROM settings WHERE key = 'marketing_settings'").catch(() => []);
  const v = rows[0]?.value ?? {};
  return {
    enabled: Boolean(v.enabled ?? false),
    providerApproved: Boolean(v.providerApproved ?? false),
    dailyLimit: Math.max(1, Number(v.dailyLimit) || 200),
  };
}

export async function saveMarketingSettings(s: MarketingSettings): Promise<void> {
  const val: MarketingSettings = {
    enabled: Boolean(s.enabled),
    providerApproved: Boolean(s.providerApproved),
    dailyLimit: Math.min(5000, Math.max(1, Number(s.dailyLimit) || 200)),
  };
  await sql(
    "INSERT INTO settings (key, value, updated_at) VALUES ('marketing_settings', $1::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
    [JSON.stringify(val)],
  );
}

export async function subscriberCounts(): Promise<{ subscribed: number; unsubscribed: number; customers: number }> {
  const [sub, unsub, cust] = await Promise.all([
    sql<{ n: number }>("SELECT count(*)::int AS n FROM subscribers WHERE status = 'subscribed'"),
    sql<{ n: number }>("SELECT count(*)::int AS n FROM subscribers WHERE status = 'unsubscribed'"),
    sql<{ n: number }>("SELECT count(*)::int AS n FROM customers WHERE accepts_marketing = true").catch(() => [{ n: 0 }]),
  ]);
  return {
    subscribed: sub[0]?.n ?? 0,
    unsubscribed: unsub[0]?.n ?? 0,
    customers: cust[0]?.n ?? 0,
  };
}

function toCampaignFull(c: CampaignRow, extra: { products?: string[]; buttonText?: string; buttonUrl?: string }): CampaignFull {
  return {
    id: Number(c.id),
    name: c.name,
    subject: c.subject,
    preheader: c.previewText,
    body: c.bodyHtml,
    products: Array.isArray(extra.products) ? extra.products.map(String) : [],
    buttonText: String(extra.buttonText || ""),
    buttonUrl: String(extra.buttonUrl || ""),
    audience: parseAudience(c.audience),
    status: c.status,
    scheduledAt: null,
    finishedAt: c.sentAt,
    updatedAt: c.createdAt,
  };
}

export async function listCampaignsWithStats(): Promise<(CampaignFull & { stats: CampaignStats })[]> {
  const [rows, metas, recips] = await Promise.all([
    listCampaigns(),
    sql<{ key: string; value: { products?: string[]; buttonText?: string; buttonUrl?: string } }>(
      "SELECT key, value FROM settings WHERE key LIKE 'campaign_meta:%'",
    ).catch(() => []),
    sql<{ campaign_id: string; total: number; sent: number; queued: number }>(
      `SELECT campaign_id::text, count(*)::int AS total,
              count(*) FILTER (WHERE status = 'sent')::int AS sent,
              count(*) FILTER (WHERE status = 'pending')::int AS queued
         FROM campaign_recipients GROUP BY campaign_id`,
    ).catch(() => []),
  ]);
  const metaMap = new Map(metas.map((m) => [m.key.replace("campaign_meta:", ""), m.value]));
  const recMap = new Map(recips.map((r) => [r.campaign_id, r]));
  return rows.map((c) => {
    const rec = recMap.get(c.id);
    const total = rec?.total ?? c.totalCount;
    const sent = rec?.sent ?? c.sentCount;
    const queued = rec?.queued ?? 0;
    return {
      ...toCampaignFull(c, metaMap.get(c.id) ?? {}),
      stats: { total, sent, queued, opened: 0, clicked: 0 },
    };
  });
}

export async function getCampaignFull(id: number): Promise<{ campaign: CampaignFull; stats: CampaignStats } | null> {
  const c = await getCampaign(String(id));
  if (!c) return null;
  const [metaRows, recRows] = await Promise.all([
    sql<{ value: { products?: string[]; buttonText?: string; buttonUrl?: string } }>("SELECT value FROM settings WHERE key = $1", [
      `campaign_meta:${id}`,
    ]).catch(() => []),
    sql<{ total: number; sent: number; queued: number }>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE status = 'sent')::int AS sent,
              count(*) FILTER (WHERE status = 'pending')::int AS queued
         FROM campaign_recipients WHERE campaign_id = $1`,
      [id],
    ).catch(() => []),
  ]);
  const rec = recRows[0];
  return {
    campaign: toCampaignFull(c, metaRows[0]?.value ?? {}),
    stats: {
      total: rec?.total || c.totalCount,
      sent: rec?.sent || c.sentCount,
      queued: rec?.queued || 0,
      opened: 0,
      clicked: 0,
    },
  };
}

export async function audienceSubscribers(a: Audience): Promise<{ id: string; email: string }[]> {
  switch (a.type) {
    case "buyers":
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND EXISTS (SELECT 1 FROM orders o WHERE lower(o.email) = lower(s.email))`,
      );
    case "repeat":
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND (SELECT count(*) FROM orders o WHERE lower(o.email) = lower(s.email)) >= 2`,
      );
    case "no_orders":
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND NOT EXISTS (SELECT 1 FROM orders o WHERE lower(o.email) = lower(s.email))`,
      );
    case "city":
      if (!a.city) return [];
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND EXISTS (SELECT 1 FROM orders o WHERE lower(o.email) = lower(s.email) AND lower(o.shipping_address->>'city') = lower($1))`,
        [a.city],
      );
    case "brand":
      if (!a.brand) return [];
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND EXISTS (
              SELECT 1 FROM orders o, jsonb_array_elements(o.lines) l
              JOIN products p ON p.id::text = (l->>'productId')
              WHERE lower(o.email) = lower(s.email) AND lower(p.vendor) = lower($1)
            )`,
        [a.brand],
      );
    case "inactive":
      return sql<{ id: string; email: string }>(
        `SELECT s.id::text, s.email FROM subscribers s
          WHERE s.status = 'subscribed'
            AND NOT EXISTS (
              SELECT 1 FROM orders o WHERE lower(o.email) = lower(s.email) AND o.created_at >= now() - ($1 || ' days')::interval
            )`,
        [String(a.days)],
      );
    default:
      return sql<{ id: string; email: string }>("SELECT id::text, email FROM subscribers WHERE status = 'subscribed'");
  }
}

export async function loadProductCards(ids: string[]): Promise<ProductCard[]> {
  const numIds = ids.map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0).slice(0, 12);
  if (!numIds.length) return [];
  const rows = await sql<{ id: string; title: string; image: string; price: string | null }>(
    `SELECT p.id::text, p.title,
            COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image,
            (SELECT min(v.price)::text FROM variants v WHERE v.product_id = p.id) AS price
       FROM products p WHERE p.id = ANY($1::bigint[])`,
    [numIds],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  return numIds
    .map((id) => byId.get(String(id)))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map((r) => ({ id: r.id, title: r.title, image: r.image, price: parseFloat(r.price || "0") || 0 }));
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] || c);

export function renderCampaignHtml(
  c: { subject: string; preheader: string; body: string; buttonText: string; buttonUrl: string },
  products: ProductCard[],
  siteUrl: string,
  storeName: string,
): string {
  const base = siteUrl.replace(/\/$/, "");
  const cloud = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
  const mediaUrl = (raw: string, w: number) => {
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/media\//, "").split("?")[0];
    if (cloud && clean) return `https://res.cloudinary.com/${cloud}/image/upload/w_${w},c_limit,f_auto,q_auto/vappods/${encodeURIComponent(clean)}`;
    return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
  };
  const logoUrl = mediaUrl("/media/vape_pods_logo_white.png", 360);
  const btnHref = c.buttonUrl ? (c.buttonUrl.startsWith("http") ? c.buttonUrl : `${base}${c.buttonUrl.startsWith("/") ? "" : "/"}${c.buttonUrl}`) : "";
  const cards = products.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0 8px"><tr>${products
        .map((p, i) => {
          const img = p.image ? mediaUrl(p.image, 320) : "";
          const rowBreak = i > 0 && i % 2 === 0 ? "</tr><tr>" : "";
          return `${rowBreak}<td width="50%" valign="top" style="padding:6px">
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:center;background:#fff">
              ${img ? `<img src="${esc(img)}" alt="${esc(p.title)}" style="width:100%;max-width:160px;height:140px;object-fit:contain;margin:0 auto 8px;display:block"/>` : ""}
              <div style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.35">${esc(p.title)}</div>
              <div style="font-size:13px;font-weight:800;color:#065f46;margin-top:4px">AED ${p.price.toFixed(2)}</div>
            </div>
          </td>`;
        })
        .join("")}</tr></table>`
    : "";

  return `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b">
  ${c.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${esc(c.preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <tr>
      <td style="background:#064e3b;border-bottom:3px solid #d4a017;padding:18px 24px">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td align="left" valign="middle">
              <img src="${esc(logoUrl)}" alt="${esc(storeName)}" height="32" style="display:block;height:32px;width:auto;max-width:190px;border:0" />
            </td>
            <td align="right" valign="middle" style="font-size:12px;font-weight:600;color:#d1fae5;white-space:nowrap">Exclusive Offer</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr><td style="padding:24px;font-size:14.5px;line-height:1.65;color:#334155">
      ${c.body || "<p style='color:#94a3b8'>Write your message…</p>"}
      ${cards}
      ${c.buttonText && btnHref ? `<div style="margin:24px 0 8px;text-align:center"><a href="${esc(btnHref)}" style="display:inline-block;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 26px;border-radius:10px">${esc(c.buttonText)}</a></div>` : ""}
    </td></tr>
    <tr><td style="background:#f8fafc;padding:16px 24px;font-size:12px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0">
      <strong style="color:#064e3b">${esc(storeName)} UAE</strong> · You received this email because you subscribed to updates.
    </td></tr>
  </table></body></html>`;
}

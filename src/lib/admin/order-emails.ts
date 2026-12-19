import "server-only";
import { headers } from "next/headers";
import { sql } from "@/lib/db";
import { sendMail } from "@/lib/admin/marketing";
import { cloudinaryAssetUrl } from "@/lib/cloudinary";
import { getSiteSettings } from "@/lib/data/site-config";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import {
  DEFAULT_TEMPLATES,
  type EmailEvent,
  type EmailSettings,
  type EmailTemplate,
} from "@/app/(admin)/admin/emails/config";

export interface EmailOrderItem {
  title: string;
  variant?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image?: string | null;
}

export interface OrderEmailPayload {
  orderId?: string | number;
  orderToken?: string;
  orderName: string;
  createdAt?: string;
  customerName: string;
  customerEmail?: string | null;
  phone?: string | null;
  currency?: string;
  subtotal?: number;
  shipping?: number;
  totalAmount?: number;
  total: string;
  status: string;
  address: string;
  addressLines?: string[];
  paymentMethod?: string;
  note?: string;
  items?: EmailOrderItem[];
  siteOrigin?: string;
}

/**
 * Resolves the live site origin (protocol + host) for email links.
 * Priority: Website address saved in Admin → Emails -> active request host -> env URL -> Vercel URL -> fallback.
 * The saved address comes first so emails sent from a second domain (e.g. a locked staging site) still link to the live shop.
 */
export async function resolveSiteOrigin(configuredUrl?: string): Promise<string> {
  const saved =
    configuredUrl !== undefined
      ? configuredUrl
      : (
          await sql<{ url: string }>("SELECT COALESCE(value->>'publicUrl', '') AS url FROM settings WHERE key = 'email_settings'").catch(() => [])
        )[0]?.url;
  const cfg = String(saved ?? "").trim().replace(/\/$/, "");
  if (cfg && /^https?:\/\//i.test(cfg)) return cfg;
  try {
    const h = await headers();
    const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim();
    if (host) {
      const rawProto = (h.get("x-forwarded-proto") || "").split(",")[0].trim();
      const proto = rawProto || (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // Outside request context (e.g. background job)
  }
  const envUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`;
  }
  if (process.env.VERCEL_URL?.trim()) {
    return `https://${process.env.VERCEL_URL.trim()}`;
  }
  return "https://vappods.ae";
}

function esc(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderVars(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

export function resolvePublicMediaUrl(raw?: string | null, width = 200, origin = "https://vappods.ae"): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  const clean = s.replace(/^\/media\//, "").split("?")[0];
  if (clean) {
    const cdn = cloudinaryAssetUrl(clean, width);
    if (cdn) return cdn;
  }
  const base = origin.replace(/\/$/, "") || "https://vappods.ae";
  return `${base}${s.startsWith("/") ? s : `/${s}`}`;
}

export async function resolveEmailLogoUrl(origin?: string): Promise<string> {
  return resolvePublicMediaUrl(ADMIN_BRAND.whiteLogoSrc, 360, origin);
}

function statusPillColors(status: string): { bg: string; fg: string } {
  const s = status.toLowerCase();
  if (s.includes("new") || s.includes("received") || s.includes("pending")) return { bg: "#b45309", fg: "#ffffff" };
  if (s.includes("confirm") || s.includes("deliver")) return { bg: "#047857", fg: "#ffffff" };
  if (s.includes("ship")) return { bg: "#1d4ed8", fg: "#ffffff" };
  if (s.includes("cancel") || s.includes("return")) return { bg: "#be123c", fg: "#ffffff" };
  return { bg: "#064e3b", fg: "#ffffff" };
}

function cleanPhoneDigits(phone?: string | null): string {
  return String(phone || "").replace(/[^\d]/g, "");
}

function formatUaeDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dubai",
  });
}

export function wrapEmailHtml(body: string, storeName: string, logoUrl?: string, tag = "Order update") {
  const headerLogo = logoUrl
    ? `<img src="${esc(logoUrl)}" alt="${esc(storeName)}" height="32" style="display:block;height:32px;width:auto;max-width:190px;border:0" />`
    : `<span style="font-weight:800;font-size:18px;letter-spacing:0.04em;color:#ffffff">${esc(storeName.toUpperCase())}</span>`;

  return `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;-webkit-font-smoothing:antialiased">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
  <tr>
    <td style="background:#064e3b;border-bottom:3px solid #d4a017;padding:18px 24px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td align="left" valign="middle">${headerLogo}</td>
          <td align="right" valign="middle" style="font-size:12px;font-weight:600;color:#d1fae5;white-space:nowrap">${esc(tag)}</td>
        </tr>
      </table>
    </td>
  </tr>
  <tr>
    <td style="padding:24px">${body}</td>
  </tr>
  <tr>
    <td align="center" style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b">
      <strong style="color:#064e3b">${esc(storeName)} UAE</strong>
    </td>
  </tr>
</table>
</body></html>`;
}

export function renderOrderEmailHtml(opts: {
  bodyHtml: string;
  storeName: string;
  logoUrl?: string;
  isStaff: boolean;
  publicUrl: string;
  storeWhatsapp?: string;
  data: OrderEmailPayload;
}): string {
  const { bodyHtml, storeName, logoUrl, isStaff, publicUrl, storeWhatsapp, data } = opts;
  const currency = data.currency || "AED";
  const fmt = (n: number) => `${currency} ${n.toFixed(2)}`;
  const pill = statusPillColors(data.status);
  const dateLabel = formatUaeDate(data.createdAt);
  const paymentLabel = data.paymentMethod || "Cash on delivery";
  const items = data.items ?? [];

  const itemsRows = items
    .map((it) => {
      const thumb = it.image ? resolvePublicMediaUrl(it.image, 120, publicUrl) : "";
      const imgCell = thumb
        ? `<img src="${esc(thumb)}" alt="${esc(it.title)}" width="52" height="52" style="display:block;width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#ffffff" />`
        : `<div style="width:52px;height:52px;border-radius:10px;border:1px solid #e2e8f0;background:#f1f5f9"></div>`;
      return `<tr>
        <td width="64" valign="top" style="padding:12px 0;border-bottom:1px solid #f1f5f9">${imgCell}</td>
        <td valign="top" style="padding:12px 10px 12px 0;border-bottom:1px solid #f1f5f9">
          <div style="font-size:13.5px;font-weight:700;color:#0f172a;line-height:1.35">${esc(it.title)}</div>
          ${it.variant ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${esc(it.variant)}</div>` : ""}
          <div style="font-size:12px;color:#64748b;margin-top:3px">Qty ${it.quantity} &times; ${fmt(it.unitPrice)}</div>
        </td>
        <td align="right" valign="top" style="padding:12px 0;border-bottom:1px solid #f1f5f9;font-size:13.5px;font-weight:700;color:#0f172a;white-space:nowrap">${fmt(it.lineTotal)}</td>
      </tr>`;
    })
    .join("");

  const subtotalVal = typeof data.subtotal === "number" ? data.subtotal : typeof data.totalAmount === "number" ? data.totalAmount : null;
  const shippingVal = typeof data.shipping === "number" ? data.shipping : 0;
  const totalDisplay = typeof data.totalAmount === "number" ? fmt(data.totalAmount) : data.total;

  const summaryBlock = items.length
    ? `<div style="margin-top:22px">
        <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#065f46;margin-bottom:6px">Order summary</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${itemsRows}</table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:10px">
          ${
            subtotalVal !== null
              ? `<tr>
                  <td style="padding:4px 0;font-size:13px;color:#64748b">Subtotal</td>
                  <td align="right" style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a">${fmt(subtotalVal)}</td>
                </tr>`
              : ""
          }
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#64748b">Delivery</td>
            <td align="right" style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a">${shippingVal > 0 ? fmt(shippingVal) : "Free"}</td>
          </tr>
          <tr>
            <td style="padding:12px 0 4px;font-size:15px;font-weight:800;color:#0f172a">Total (${esc(paymentLabel.toLowerCase())})</td>
            <td align="right" style="padding:12px 0 4px;font-size:17px;font-weight:800;color:#065f46">${esc(totalDisplay)}</td>
          </tr>
        </table>
      </div>`
    : "";

  const addrLines = (data.addressLines?.length ? data.addressLines : [data.customerName, data.phone || "", data.address, "United Arab Emirates"]).filter(Boolean);
  const addressHtml = addrLines
    .map((l, idx) => (idx === 0 ? `<div style="font-weight:700;color:#0f172a">${esc(l)}</div>` : `<div style="color:#475569;margin-top:2px">${esc(l)}</div>`))
    .join("");

  const infoGrid = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff">
    <tr>
      <td width="58%" valign="top" style="padding:16px;font-size:13px;line-height:1.45">
        <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">Delivery address</div>
        ${addressHtml}
      </td>
      <td width="42%" valign="top" style="padding:16px;font-size:13px;line-height:1.45;border-left:1px solid #f1f5f9">
        <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">Payment</div>
        <div style="font-weight:700;color:#0f172a">${esc(paymentLabel)}</div>
        <div style="color:#475569;margin-top:2px">${esc(totalDisplay)}</div>
      </td>
    </tr>
  </table>`;

  const noteBlock = data.note?.trim()
    ? `<div style="margin-top:14px;padding:11px 14px;border-radius:10px;background:#fefce8;border:1px solid #fde68a;font-size:12.5px;color:#713f12">
        <strong>Note:</strong> ${esc(data.note.trim())}
      </div>`
    : "";

  const base = publicUrl.replace(/\/$/, "");
  const custDigits = cleanPhoneDigits(data.phone);
  const storeWaDigits = cleanPhoneDigits(storeWhatsapp);
  const adminUrl = data.orderId ? `${base}/admin/orders/${data.orderId}` : `${base}/admin/orders`;
  const orderTrackUrl = data.orderToken ? `${base}/checkout/thank-you/${encodeURIComponent(data.orderToken)}` : base;

  const btnStyle = (bg: string) =>
    `display:inline-block;padding:11px 18px;border-radius:10px;background:${bg};color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;margin-right:8px;margin-top:8px`;

  const actionsBlock = isStaff
    ? `<div style="margin-top:18px">
        <a href="${esc(adminUrl)}" style="${btnStyle("#064e3b")}">Open order in admin</a>
        ${data.phone ? `<a href="tel:${esc(data.phone)}" style="${btnStyle("#334155")}">Call customer</a>` : ""}
        ${custDigits ? `<a href="https://wa.me/${custDigits}" style="${btnStyle("#22c55e")}">WhatsApp</a>` : ""}
      </div>`
    : `<div style="margin-top:18px">
        <a href="${esc(orderTrackUrl)}" style="${btnStyle("#064e3b")}">View order</a>
        ${storeWaDigits ? `<a href="https://wa.me/${storeWaDigits}" style="${btnStyle("#22c55e")}">WhatsApp support</a>` : ""}
      </div>`;

  const orderHeaderCard = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;margin-bottom:20px">
    <tr>
      <td style="padding:16px 18px" valign="middle">
        <div style="font-size:10.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#94a3b8">Order</div>
        <div style="font-size:21px;font-weight:800;color:#0f172a;margin-top:2px;line-height:1.15">${esc(data.orderName)}</div>
        ${dateLabel ? `<div style="font-size:12px;color:#64748b;margin-top:4px">${esc(dateLabel)}</div>` : ""}
      </td>
      <td align="right" valign="middle" style="padding:16px 18px">
        <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:${pill.bg};color:${pill.fg};font-size:12px;font-weight:700">${esc(data.status)}</span>
      </td>
    </tr>
  </table>`;

  const fullBody = `${orderHeaderCard}
    <div style="font-size:14px;line-height:1.65;color:#1e293b">${bodyHtml}</div>
    ${summaryBlock}
    ${infoGrid}
    ${noteBlock}
    ${actionsBlock}`;

  return wrapEmailHtml(fullBody, storeName, logoUrl, isStaff ? "Staff notification" : "Order confirmation");
}

/**
 * Fires customer and/or staff notification emails using Admin → Emails settings & templates
 * (sending via Brevo HTTP API v3 when BREVO_API_KEY is configured, else SMTP).
 * Never throws so checkout or order updates are never blocked by email failures.
 */
export async function sendOrderEmails(
  events: EmailEvent[],
  data: OrderEmailPayload,
): Promise<void> {
  try {
    const [metaRows, tplRows, site] = await Promise.all([
      sql<{ value: Partial<EmailSettings> }>("SELECT value FROM settings WHERE key = 'email_settings'").catch(() => []),
      sql<{ value: Record<string, Partial<EmailTemplate>> }>("SELECT value FROM settings WHERE key = 'email_templates'").catch(() => []),
      getSiteSettings().catch(() => null),
    ]);
    const meta = metaRows[0]?.value ?? {};
    if (meta.enabled === false) return;

    const storeName = meta.fromName?.trim() || "Vape Pods";
    // saved Website address first; else the domain the order was placed on (captured at checkout)
    const savedUrl = String(meta.publicUrl || "").trim();
    const publicUrl = /^https?:\/\//i.test(savedUrl) ? savedUrl.replace(/\/$/, "") : data.siteOrigin?.trim() || (await resolveSiteOrigin(""));
    const logoUrl = await resolveEmailLogoUrl(publicUrl);
    const storeWhatsapp = site?.productPage?.whatsappNumber || site?.phone || "";
    const savedTpls = tplRows[0]?.value ?? {};
    const vars: Record<string, string> = {
      order_name: data.orderName,
      customer_name: data.customerName || "Customer",
      total: data.total,
      status: data.status,
      address: data.address,
      store_name: storeName,
    };

    const staff = Array.isArray(meta.staff) ? meta.staff : [];

    for (const event of events) {
      const tpl: EmailTemplate = {
        ...DEFAULT_TEMPLATES[event],
        ...(savedTpls[event] ?? {}),
      };
      if (!tpl.enabled) continue;

      const isStaff = event.startsWith("staff_");
      const subject = renderVars(tpl.subject, vars);
      const bodyHtml = renderVars(tpl.body, vars);
      const html = renderOrderEmailHtml({
        bodyHtml,
        storeName,
        logoUrl,
        isStaff,
        publicUrl,
        storeWhatsapp,
        data,
      });

      if (isStaff) {
        const recipients = staff
          .filter((s) => s.email?.trim() && Array.isArray(s.events) && s.events.includes(event))
          .map((s) => s.email.trim());
        const targets = recipients.length ? recipients : meta.fromEmail ? [meta.fromEmail.trim()] : [];
        for (const to of [...new Set(targets)]) {
          await sendMail(to, subject, html, event).catch((e) => console.warn("[order-email]", event, to, (e as Error).message));
        }
      } else if (data.customerEmail?.trim()) {
        await sendMail(data.customerEmail.trim(), subject, html, event).catch((e) =>
          console.warn("[order-email]", event, data.customerEmail, (e as Error).message),
        );
      }
    }
  } catch (e) {
    console.warn("[order-email]", (e as Error).message);
  }
}

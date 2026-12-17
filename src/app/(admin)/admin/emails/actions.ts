"use server";

import nodemailer from "nodemailer";
import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { saveEmailTemplates, saveSmtpSetting } from "@/lib/admin/extras";
import { getBrevoApiKey, getSmtpConfig, sendMail } from "@/lib/admin/marketing";
import { renderOrderEmailHtml, resolveEmailLogoUrl, resolveSiteOrigin, wrapEmailHtml, type EmailOrderItem } from "@/lib/admin/order-emails";
import { getSiteSettings } from "@/lib/data/site-config";
import { sql } from "@/lib/db";
import {
  DEFAULT_TEMPLATES,
  TEMPLATE_INFO,
  type EmailEvent,
  type EmailSettings,
  type EmailTemplate,
} from "./config";

type R = { ok: boolean; error?: string; message?: string };
const isEvent = (k: string): k is EmailEvent => k in TEMPLATE_INFO;

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const rows = await sql<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]).catch(() => []);
  return rows[0]?.value ?? fallback;
}

async function writeSetting(key: string, value: unknown) {
  await sql(
    "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
    [key, JSON.stringify(value)]
  );
}

export async function saveEmailSettingsAction(input: Partial<EmailSettings>): Promise<R> {
  try {
    const me = await requirePerm("settings");
    const existingSmtp = await getSmtpConfig();
    const existingMeta = await readSetting<Record<string, unknown>>("email_settings", {});

    const host = String(input.smtp?.host ?? existingSmtp.host).trim();
    const port = Number(input.smtp?.port ?? existingSmtp.port) || 587;
    const user = String(input.smtp?.user ?? existingSmtp.user).trim();
    const pass = input.smtp?.pass ? String(input.smtp.pass) : existingSmtp.pass;
    const secure = Boolean(input.smtp?.secure ?? existingSmtp.secure);
    const fromName = String(input.fromName ?? existingMeta.fromName ?? "Vape Pods").trim();
    const fromEmail = String(input.fromEmail ?? existingMeta.fromEmail ?? user).trim();
    const from = fromName && fromEmail ? `${fromName} <${fromEmail}>` : fromEmail || existingSmtp.from;

    await saveSmtpSetting({ host, port, user, pass, from, secure }, me.name);
    await writeSetting("email_settings", {
      enabled: Boolean(input.enabled ?? existingMeta.enabled ?? true),
      fromName,
      fromEmail,
      replyTo: String(input.replyTo ?? existingMeta.replyTo ?? "").trim(),
      publicUrl: String(input.publicUrl ?? existingMeta.publicUrl ?? "").trim(),
      staff: Array.isArray(input.staff) ? input.staff : (existingMeta.staff ?? []),
    });

    revalidatePath("/admin/emails");
    return { ok: true, message: "Email settings saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function checkConnectionAction(): Promise<R> {
  try {
    await requirePerm("settings");
    const cfg = await getSmtpConfig();
    const brevoKey = getBrevoApiKey(cfg.pass);
    if (brevoKey) {
      const res = await fetch("https://api.brevo.com/v3/account", {
        headers: { "api-key": brevoKey, accept: "application/json" },
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return { ok: false, error: `Brevo API ${res.status}: ${body || res.statusText}` };
      }
      const acc = (await res.json()) as { email?: string; companyName?: string };
      return { ok: true, message: `Connected to Brevo API (${acc.companyName || acc.email || "OK"}).` };
    }
    if (!cfg.host || !cfg.user) return { ok: false, error: "Enter SMTP server and username first, or set BREVO_API_KEY." };
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transporter.verify();
    return { ok: true, message: "Connected — the mail server accepted the login." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Connection failed." };
  }
}

function renderVars(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

export async function previewTemplateAction(
  key: string,
  draft?: Partial<EmailTemplate>
): Promise<{ ok: boolean; subject?: string; html?: string; error?: string }> {
  try {
    await requirePerm("settings");
    if (!isEvent(key)) return { ok: false, error: "Unknown template." };
    const [saved, shop, meta, site, ord] = await Promise.all([
      readSetting<Record<string, Partial<EmailTemplate>>>("email_templates", {}),
      readSetting<{ name?: string }>("shop", { name: "Vape Pods" }),
      readSetting<Partial<EmailSettings>>("email_settings", {}),
      getSiteSettings().catch(() => null),
      sql<{
        id: string;
        number: number;
        token: string;
        created_at: Date;
        phone: string | null;
        subtotal: string;
        shipping: string;
        total: string;
        currency: string;
        note: string;
        fulfillment_status: string;
        shipping_address: Record<string, string> | null;
        lines: { title?: string; variantTitle?: string; quantity?: number; price?: number; image?: string }[] | null;
      }>(
        "SELECT id::text, number, token, created_at, phone, subtotal::text, shipping::text, total::text, currency, COALESCE(note,'') AS note, fulfillment_status, shipping_address, lines FROM orders ORDER BY created_at DESC LIMIT 1"
      ).catch(() => []),
    ]);
    const resolvedUrl = await resolveSiteOrigin(meta.publicUrl);
    const logoUrl = await resolveEmailLogoUrl(resolvedUrl);

    const tpl = { ...DEFAULT_TEMPLATES[key], ...(saved[key] ?? {}), ...(draft ?? {}) };
    const o = ord[0];
    const sa = o?.shipping_address ?? null;
    const currency = o?.currency || "AED";
    const subtotalNum = o ? Number(o.subtotal || 0) : 135;
    const shippingNum = o ? Number(o.shipping || 0) : 0;
    const totalNum = o ? Number(o.total || 0) : 135;
    const customerName = sa?.name || "Ahmed Al Mansoori";
    const phone = sa?.phone || o?.phone || "+971 50 123 4567";
    const addr = sa
      ? [sa.address1, sa.address2, sa.city, sa.province].filter(Boolean).join(", ")
      : "Business Bay, Dubai";
    const addressLines = sa
      ? [customerName, phone, sa.address1, sa.address2, sa.city, sa.province, sa.country || "United Arab Emirates"].filter(Boolean)
      : [customerName, phone, "Business Bay", "Dubai", "United Arab Emirates"];

    const items: EmailOrderItem[] =
      o && Array.isArray(o.lines) && o.lines.length
        ? o.lines.map((l) => {
            const qty = Number(l.quantity || 1);
            const unit = Number(l.price || 0);
            return {
              title: l.title || "Product",
              variant: l.variantTitle || "",
              quantity: qty,
              unitPrice: unit,
              lineTotal: unit * qty,
              image: l.image || null,
            };
          })
        : [
            {
              title: "Vaporesso XROS 6 Pod Kit",
              variant: "Midnight Black",
              quantity: 1,
              unitPrice: 135,
              lineTotal: 135,
              image: "/media/demo-vaporesso-xros-6-pod-kit-1.jpg",
            },
          ];

    const statusLabel =
      key === "order_received" || key === "staff_new_order"
        ? "New"
        : key === "order_confirmed"
          ? "Confirmed"
          : key === "order_shipped"
            ? "Shipped"
            : key === "order_delivered"
              ? "Delivered"
              : key === "order_cancelled"
                ? "Cancelled"
                : key === "order_returned"
                  ? "Returned"
                  : o?.fulfillment_status || "Confirmed";

    const storeName = meta.fromName || shop.name || "Vape Pods";
    const vars = {
      order_name: o ? `#${o.number}` : "#1042",
      customer_name: customerName,
      total: `${currency} ${totalNum.toFixed(2)}`,
      status: statusLabel,
      address: addr,
      store_name: storeName,
    };

    const html = renderOrderEmailHtml({
      bodyHtml: renderVars(tpl.body, vars),
      storeName,
      logoUrl,
      isStaff: key.startsWith("staff_"),
      publicUrl: resolvedUrl,
      storeWhatsapp: site?.productPage?.whatsappNumber || site?.phone || "",
      data: {
        orderId: o?.id,
        orderToken: o?.token,
        orderName: vars.order_name,
        createdAt: o?.created_at?.toISOString(),
        customerName,
        phone,
        currency,
        subtotal: subtotalNum,
        shipping: shippingNum,
        totalAmount: totalNum,
        total: vars.total,
        status: statusLabel,
        address: addr,
        addressLines,
        paymentMethod: "Cash on delivery",
        note: o?.note || "Payment: Cash on delivery (COD)",
        items,
      },
    });

    return {
      ok: true,
      subject: renderVars(tpl.subject, vars),
      html,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not render preview." };
  }
}

export async function sendTestAction(key: string, to: string, draft?: Partial<EmailTemplate>): Promise<R> {
  try {
    await requirePerm("settings");
    const email = String(to || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
    const p = await previewTemplateAction(key, draft);
    if (!p.ok || !p.html) return { ok: false, error: p.error || "Could not build the email." };
    await sendMail(email, `[Test] ${p.subject}`, p.html, `test:${key}`);
    revalidatePath("/admin/emails");
    return { ok: true, message: `Test sent to ${email}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not send test email." };
  }
}

export async function saveTemplateAction(key: string, t: Partial<EmailTemplate>): Promise<R> {
  try {
    const me = await requirePerm("settings");
    if (!isEvent(key)) return { ok: false, error: "Unknown template." };
    const all = await readSetting<Record<string, EmailTemplate>>("email_templates", {} as Record<string, EmailTemplate>);
    const next = {
      ...all,
      [key]: {
        enabled: t.enabled ?? DEFAULT_TEMPLATES[key].enabled,
        subject: String(t.subject ?? DEFAULT_TEMPLATES[key].subject),
        body: String(t.body ?? DEFAULT_TEMPLATES[key].body),
      },
    };
    await saveEmailTemplates(next as unknown as Record<string, { subject: string; body: string }>, me.name);
    revalidatePath("/admin/emails");
    return { ok: true, message: "Template saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function resetTemplateAction(key: string): Promise<R> {
  try {
    const me = await requirePerm("settings");
    if (!isEvent(key)) return { ok: false, error: "Unknown template." };
    const all = await readSetting<Record<string, EmailTemplate>>("email_templates", {} as Record<string, EmailTemplate>);
    const next = { ...all, [key]: DEFAULT_TEMPLATES[key] };
    await saveEmailTemplates(next as unknown as Record<string, { subject: string; body: string }>, me.name);
    revalidatePath("/admin/emails");
    return { ok: true, message: "Back to the default text." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reset." };
  }
}

export async function viewLoggedEmailAction(id: number): Promise<{ ok: boolean; html?: string; error?: string }> {
  try {
    await requirePerm("settings");
    const r = await sql<{ subject: string; to_email: string; template: string; status: string }>(
      "SELECT subject, to_email, template, status FROM email_log WHERE id = $1",
      [Number(id)]
    );
    if (!r[0]) return { ok: false, error: "Log entry not found." };
    const logoUrl = await resolveEmailLogoUrl();
    const html = wrapEmailHtml(
      `<p><strong>To:</strong> ${r[0].to_email}</p><p><strong>Subject:</strong> ${r[0].subject}</p><p><strong>Template:</strong> ${r[0].template}</p><p><strong>Status:</strong> ${r[0].status}</p>`,
      "Vape Pods",
      logoUrl
    );
    return { ok: true, html };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Not available." };
  }
}

export async function resendEmailAction(id: number): Promise<R> {
  try {
    await requirePerm("settings");
    const r = await sql<{ to_email: string; subject: string; template: string }>(
      "SELECT to_email, subject, template FROM email_log WHERE id = $1",
      [Number(id)]
    );
    if (!r[0]) return { ok: false, error: "Log entry not found." };
    const logoUrl = await resolveEmailLogoUrl();
    await sendMail(r[0].to_email, r[0].subject, wrapEmailHtml(`<p>${r[0].subject}</p>`, "Vape Pods", logoUrl), r[0].template);
    revalidatePath("/admin/emails");
    return { ok: true, message: "Sent again." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not resend." };
  }
}

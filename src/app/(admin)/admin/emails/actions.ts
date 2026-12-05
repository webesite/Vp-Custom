"use server";

import nodemailer from "nodemailer";
import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { saveEmailTemplates, saveSmtpSetting } from "@/lib/admin/extras";
import { getSmtpConfig, sendMail } from "@/lib/admin/marketing";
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
      publicUrl: String(input.publicUrl ?? existingMeta.publicUrl ?? "https://vappods.ae").trim(),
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
    if (!cfg.host || !cfg.user) return { ok: false, error: "Enter SMTP server and username first." };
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

function wrapHtml(body: string, storeName: string) {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;color:#1e293b">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden">
<div style="background:#064e3b;color:#fff;padding:18px 24px;font-weight:700;font-size:16px">${storeName}</div>
<div style="padding:24px;font-size:14px;line-height:1.6">${body}</div>
<div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b">Cash on Delivery · UAE</div>
</div></body></html>`;
}

export async function previewTemplateAction(
  key: string,
  draft?: Partial<EmailTemplate>
): Promise<{ ok: boolean; subject?: string; html?: string; error?: string }> {
  try {
    await requirePerm("settings");
    if (!isEvent(key)) return { ok: false, error: "Unknown template." };
    const saved = await readSetting<Record<string, Partial<EmailTemplate>>>("email_templates", {});
    const shop = await readSetting<{ name?: string }>("shop", { name: "Vape Pods" });
    const ord = await sql<{ name: string; total_price: string; status: string; shipping_address: Record<string, unknown> | null }>(
      "SELECT name, total_price::text, status, shipping_address FROM orders ORDER BY created_at DESC LIMIT 1"
    ).catch(() => []);

    const tpl = { ...DEFAULT_TEMPLATES[key], ...(saved[key] ?? {}), ...(draft ?? {}) };
    const o = ord[0];
    const addr = o?.shipping_address
      ? [o.shipping_address.address1, o.shipping_address.city].filter(Boolean).join(", ")
      : "Dubai, UAE";
    const vars = {
      order_name: o?.name || "#1042",
      customer_name: String((o?.shipping_address as Record<string, unknown> | null)?.name || "Customer"),
      total: `AED ${Number(o?.total_price || 150).toFixed(2)}`,
      status: o?.status || "confirmed",
      address: addr || "Dubai, UAE",
      store_name: shop.name || "Vape Pods",
    };
    return {
      ok: true,
      subject: renderVars(tpl.subject, vars),
      html: wrapHtml(renderVars(tpl.body, vars), vars.store_name),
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
    const html = wrapHtml(
      `<p><strong>To:</strong> ${r[0].to_email}</p><p><strong>Subject:</strong> ${r[0].subject}</p><p><strong>Template:</strong> ${r[0].template}</p><p><strong>Status:</strong> ${r[0].status}</p>`,
      "Email Log"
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
    await sendMail(r[0].to_email, r[0].subject, wrapHtml(`<p>${r[0].subject}</p>`, "Vape Pods"), r[0].template);
    revalidatePath("/admin/emails");
    return { ok: true, message: "Sent again." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not resend." };
  }
}

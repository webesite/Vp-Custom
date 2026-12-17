import "server-only";
import nodemailer from "nodemailer";
import { sql } from "@/lib/db";

export interface SubscriberRow {
  id: string;
  email: string;
  name: string;
  status: string;
  source: string;
  tags: string[];
  createdAt: string;
}

export interface CampaignRow {
  id: string;
  name: string;
  subject: string;
  previewText: string;
  bodyHtml: string;
  audience: string;
  status: string;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  sentAt: string | null;
  createdAt: string;
}

export async function listSubscribers(q = ""): Promise<SubscriberRow[]> {
  const rows = q.trim()
    ? await sql<{ id: string; email: string; name: string; status: string; source: string; tags: string[]; created_at: Date }>(
        "SELECT id::text, email, name, status, source, tags, created_at FROM subscribers WHERE email ILIKE $1 OR name ILIKE $1 ORDER BY created_at DESC LIMIT 300",
        [`%${q.trim()}%`],
      )
    : await sql<{ id: string; email: string; name: string; status: string; source: string; tags: string[]; created_at: Date }>(
        "SELECT id::text, email, name, status, source, tags, created_at FROM subscribers ORDER BY created_at DESC LIMIT 300",
      );
  return rows.map((r) => ({ ...r, createdAt: r.created_at.toISOString() }));
}

export async function addSubscriber(email: string, name = "", source = "admin"): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error("Valid email is required.");
  await sql(
    `INSERT INTO subscribers (email, name, source, status) VALUES ($1, $2, $3, 'subscribed')
     ON CONFLICT (email) DO UPDATE SET name = COALESCE(NULLIF(EXCLUDED.name,''), subscribers.name), status = 'subscribed', updated_at = now()`,
    [clean, name.trim(), source],
  );
}

export async function toggleSubscriberStatus(id: string, status: "subscribed" | "unsubscribed"): Promise<void> {
  await sql("UPDATE subscribers SET status = $1, updated_at = now() WHERE id = $2", [status, Number(id)]);
}

export async function deleteSubscriber(id: string): Promise<void> {
  await sql("DELETE FROM subscribers WHERE id = $1", [Number(id)]);
}

export async function listCampaigns(): Promise<CampaignRow[]> {
  const rows = await sql<{
    id: string;
    name: string;
    subject: string;
    preview_text: string;
    body_html: string;
    audience: string;
    status: string;
    total_count: number;
    sent_count: number;
    failed_count: number;
    sent_at: Date | null;
    created_at: Date;
  }>("SELECT * FROM campaigns ORDER BY created_at DESC LIMIT 100");
  return rows.map((r) => ({
    id: String(r.id),
    name: r.name,
    subject: r.subject,
    previewText: r.preview_text,
    bodyHtml: r.body_html,
    audience: r.audience,
    status: r.status,
    totalCount: r.total_count,
    sentCount: r.sent_count,
    failedCount: r.failed_count,
    sentAt: r.sent_at ? r.sent_at.toISOString() : null,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function getCampaign(id: string): Promise<CampaignRow | null> {
  const rows = await sql<{
    id: string;
    name: string;
    subject: string;
    preview_text: string;
    body_html: string;
    audience: string;
    status: string;
    total_count: number;
    sent_count: number;
    failed_count: number;
    sent_at: Date | null;
    created_at: Date;
  }>("SELECT * FROM campaigns WHERE id = $1", [Number(id)]);
  const r = rows[0];
  if (!r) return null;
  return {
    id: String(r.id),
    name: r.name,
    subject: r.subject,
    previewText: r.preview_text,
    bodyHtml: r.body_html,
    audience: r.audience,
    status: r.status,
    totalCount: r.total_count,
    sentCount: r.sent_count,
    failedCount: r.failed_count,
    sentAt: r.sent_at ? r.sent_at.toISOString() : null,
    createdAt: r.created_at.toISOString(),
  };
}

export async function saveCampaign(input: { id?: string; name: string; subject: string; previewText?: string; bodyHtml: string }): Promise<string> {
  const name = input.name.trim();
  if (!name) throw new Error("Campaign name is required.");
  if (input.id) {
    await sql(
      "UPDATE campaigns SET name = $1, subject = $2, preview_text = $3, body_html = $4, updated_at = now() WHERE id = $5",
      [name, input.subject, input.previewText || "", input.bodyHtml, Number(input.id)],
    );
    return input.id;
  }
  const rows = await sql<{ id: string }>(
    "INSERT INTO campaigns (name, subject, preview_text, body_html) VALUES ($1, $2, $3, $4) RETURNING id",
    [name, input.subject, input.previewText || "", input.bodyHtml],
  );
  return String(rows[0].id);
}

export async function deleteCampaign(id: string): Promise<void> {
  await sql("DELETE FROM campaigns WHERE id = $1", [Number(id)]);
}

export async function getSmtpConfig(): Promise<{ host: string; port: number; user: string; pass: string; from: string; secure: boolean }> {
  const rows = await sql<{ value: Record<string, unknown> }>("SELECT value FROM settings WHERE key = 'email_smtp'");
  const v = rows[0]?.value ?? {};
  return {
    host: String(v.host || process.env.SMTP_HOST || ""),
    port: Number(v.port || process.env.SMTP_PORT || 587),
    user: String(v.user || process.env.SMTP_USER || ""),
    pass: String(v.pass || process.env.SMTP_PASS || ""),
    from: String(v.from || process.env.SMTP_FROM || "Vape Pods <noreply@vappods.ae>"),
    secure: Boolean(v.secure ?? false),
  };
}

function parseFrom(from: string): { name: string; email: string } {
  const m = from.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim(), email: m[2].trim() };
  return { name: "Vape Pods", email: from.trim() || "noreply@vappods.ae" };
}

export function getBrevoApiKey(smtpPass?: string): string {
  if (smtpPass && smtpPass.trim().startsWith("xkeysib-")) return smtpPass.trim();
  return (process.env.BREVO_API_KEY || "").trim();
}

export async function sendMail(to: string, subject: string, html: string, template = "manual"): Promise<void> {
  const cfg = await getSmtpConfig();
  const brevoKey = getBrevoApiKey(cfg.pass);
  try {
    if (brevoKey) {
      const sender = parseFrom(cfg.from);
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender,
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`Brevo API ${res.status}: ${body || res.statusText}`);
      }
    } else {
      if (!cfg.host || !cfg.user) throw new Error("Email is not configured. Set BREVO_API_KEY or configure SMTP in Admin -> Emails.");
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: { user: cfg.user, pass: cfg.pass },
      });
      await transporter.sendMail({ from: cfg.from, to, subject, html });
    }
    await sql("INSERT INTO email_log (to_email, subject, template, status) VALUES ($1, $2, $3, 'sent')", [to, subject, template]);
  } catch (e) {
    await sql("INSERT INTO email_log (to_email, subject, template, status, error) VALUES ($1, $2, $3, 'failed', $4)", [
      to,
      subject,
      template,
      (e as Error).message,
    ]);
    throw e;
  }
}

export async function dispatchCampaign(id: string): Promise<{ sent: number; failed: number }> {
  const c = await getCampaign(id);
  if (!c) throw new Error("Campaign not found.");
  if (!c.subject.trim()) throw new Error("Subject is required before sending.");
  const subs = await sql<{ id: string; email: string }>("SELECT id::text, email FROM subscribers WHERE status = 'subscribed'");
  await sql("UPDATE campaigns SET status = 'sending', total_count = $1, updated_at = now() WHERE id = $2", [subs.length, Number(id)]);
  let sent = 0;
  let failed = 0;
  for (const s of subs) {
    try {
      await sendMail(s.email, c.subject, c.bodyHtml, `campaign:${id}`);
      sent++;
    } catch {
      failed++;
    }
  }
  await sql("UPDATE campaigns SET status = 'sent', sent_count = $1, failed_count = $2, sent_at = now(), updated_at = now() WHERE id = $3", [
    sent,
    failed,
    Number(id),
  ]);
  return { sent, failed };
}

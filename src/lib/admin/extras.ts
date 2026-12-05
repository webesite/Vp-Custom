import "server-only";
import { sql } from "@/lib/db";
import { purge } from "./purge";

export interface DiscountCode {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minOrder: number;
  active: boolean;
  note: string;
}

export interface TrackingConfig {
  gaId: string;
  gtmId: string;
  gscCode: string;
  metaPixelId: string;
  clarityId: string;
}

export interface SeoConfig {
  titleSuffix: string;
  defaultDescription: string;
  ogImage: string;
  robotsExtra: string;
}

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const rows = await sql<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0]?.value ?? fallback;
}

async function writeSetting(key: string, value: unknown, actor: string): Promise<void> {
  await sql(
    "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
    [key, JSON.stringify(value)],
  );
  await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'setting.save', 'settings', $2)", [actor, key]);
  purge({ kind: "shop" });
}

export const getDiscounts = () => readSetting<DiscountCode[]>("discounts", []);
export const saveDiscounts = (list: DiscountCode[], actor: string) => writeSetting("discounts", list, actor);

export const getTracking = () =>
  readSetting<TrackingConfig>("tracking", { gaId: "", gtmId: "", gscCode: "", metaPixelId: "", clarityId: "" });
export const saveTracking = (cfg: TrackingConfig, actor: string) => writeSetting("tracking", cfg, actor);

export const getSeoConfig = () =>
  readSetting<SeoConfig>("seo_config", { titleSuffix: "", defaultDescription: "", ogImage: "", robotsExtra: "" });
export const saveSeoConfig = (cfg: SeoConfig, actor: string) => writeSetting("seo_config", cfg, actor);

export const getSmtpSetting = () =>
  readSetting<{ host: string; port: number; user: string; pass: string; from: string; secure: boolean }>("email_smtp", {
    host: "",
    port: 587,
    user: "",
    pass: "",
    from: "Vape Pods <noreply@vappods.ae>",
    secure: false,
  });
export const saveSmtpSetting = (cfg: Record<string, unknown>, actor: string) => writeSetting("email_smtp", cfg, actor);

export const getEmailTemplates = () =>
  readSetting<Record<string, { subject: string; body: string }>>("email_templates", {
    order_confirm: { subject: "Order {{order_name}} confirmed", body: "<p>Thank you for your order {{order_name}}.</p>" },
    order_shipped: { subject: "Order {{order_name}} is on the way", body: "<p>Your order {{order_name}} has been dispatched.</p>" },
  });
export const saveEmailTemplates = (tpl: Record<string, { subject: string; body: string }>, actor: string) =>
  writeSetting("email_templates", tpl, actor);

export async function listEmailLogs() {
  return sql<{ id: string; to_email: string; subject: string; template: string; status: string; error: string | null; created_at: Date }>(
    "SELECT id::text, to_email, subject, template, status, error, created_at FROM email_log ORDER BY created_at DESC LIMIT 100",
  );
}

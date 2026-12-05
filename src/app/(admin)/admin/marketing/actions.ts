"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { requirePerm } from "@/lib/admin/auth";
import {
  addSubscriber,
  deleteCampaign,
  saveCampaign,
  sendMail,
} from "@/lib/admin/marketing";
import {
  audienceSubscribers,
  cleanAudience,
  getCampaignFull,
  getMarketingSettings,
  loadProductCards,
  renderCampaignHtml,
  saveMarketingSettings,
  type CampaignFull,
  type MarketingSettings,
  type ProductCard,
} from "./lib";

type R = { ok: boolean; error?: string; message?: string; id?: number; count?: number };

async function guardRun<T extends R>(fn: () => Promise<T>): Promise<T | R> {
  try {
    await requirePerm("marketing");
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function saveCampaignAction(input: Partial<CampaignFull> & { id?: number }): Promise<R> {
  return guardRun(async () => {
    const idStr = await saveCampaign({
      id: input.id ? String(input.id) : undefined,
      name: input.name || "New campaign",
      subject: input.subject || "",
      previewText: input.preheader || "",
      bodyHtml: input.body || "",
    });
    const numId = Number(idStr);
    if (input.audience) {
      await sql("UPDATE campaigns SET audience = $1 WHERE id = $2", [JSON.stringify(cleanAudience(input.audience)), numId]);
    }
    const meta = {
      products: Array.isArray(input.products) ? input.products.slice(0, 12) : [],
      buttonText: String(input.buttonText || "").slice(0, 60),
      buttonUrl: String(input.buttonUrl || "").slice(0, 500),
    };
    await sql(
      "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
      [`campaign_meta:${numId}`, JSON.stringify(meta)],
    );
    revalidatePath("/admin/marketing");
    revalidatePath(`/admin/marketing/${numId}`);
    return { ok: true, id: numId, message: "Saved." };
  });
}

export async function audienceCountAction(a: unknown): Promise<R> {
  return guardRun(async () => {
    const subs = await audienceSubscribers(cleanAudience(a));
    return { ok: true, count: subs.length };
  });
}

export async function previewCampaignAction(input: Partial<CampaignFull>): Promise<{ ok: boolean; html?: string; error?: string }> {
  try {
    await requirePerm("marketing");
    const products = await loadProductCards((input.products || []).slice(0, 12));
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae";
    const html = renderCampaignHtml(
      {
        subject: input.subject || "",
        preheader: input.preheader || "",
        body: input.body || "",
        buttonText: input.buttonText || "",
        buttonUrl: input.buttonUrl || "",
      },
      products,
      site,
      ADMIN_BRAND.name,
    );
    return { ok: true, html };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Preview failed." };
  }
}

export async function sendCampaignTestAction(input: Partial<CampaignFull>, to: string): Promise<R> {
  return guardRun(async () => {
    const email = to.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter the email address for the test.");
    const products = await loadProductCards((input.products || []).slice(0, 12));
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae";
    const html = renderCampaignHtml(
      {
        subject: input.subject || "",
        preheader: input.preheader || "",
        body: input.body || "",
        buttonText: input.buttonText || "",
        buttonUrl: input.buttonUrl || "",
      },
      products,
      site,
      ADMIN_BRAND.name,
    );
    await sendMail(email, `[Test] ${input.subject || "Campaign"}`, html, "test:campaign");
    return { ok: true, message: `Test sent to ${email}.` };
  });
}

export async function launchCampaignAction(id: number, whenIso: string | null): Promise<R> {
  return guardRun(async () => {
    const ms = await getMarketingSettings();
    if (!ms.enabled) throw new Error("Turn on email marketing first (Settings tab).");
    if (!ms.providerApproved) throw new Error("First confirm in the Settings tab that your email provider approved vape offers.");
    const data = await getCampaignFull(id);
    if (!data) throw new Error("Campaign not found.");
    const c = data.campaign;
    if (!c.subject.trim()) throw new Error("Subject is required before sending.");

    const subs = await audienceSubscribers(c.audience);
    if (!subs.length) throw new Error("No matching subscribers.");

    for (const s of subs) {
      await sql(
        `INSERT INTO campaign_recipients (campaign_id, subscriber_id, email, status)
         VALUES ($1, $2, $3, 'pending')
         ON CONFLICT (campaign_id, subscriber_id) DO NOTHING`,
        [id, Number(s.id), s.email],
      );
    }

    if (whenIso) {
      const when = new Date(whenIso);
      if (isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) throw new Error("Please choose a time in the future.");
      await sql("UPDATE campaigns SET status = 'scheduled', scheduled_at = $1, total_count = $2, updated_at = now() WHERE id = $3", [
        when,
        subs.length,
        id,
      ]);
      revalidatePath("/admin/marketing");
      revalidatePath(`/admin/marketing/${id}`);
      return { ok: true, count: subs.length, message: `Scheduled for ${subs.length} subscriber${subs.length === 1 ? "" : "s"}.` };
    }

    const products = await loadProductCards(c.products);
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae";
    const html = renderCampaignHtml(
      { subject: c.subject, preheader: c.preheader, body: c.body, buttonText: c.buttonText, buttonUrl: c.buttonUrl },
      products,
      site,
      ADMIN_BRAND.name,
    );

    await sql("UPDATE campaigns SET status = 'sending', total_count = $1, updated_at = now() WHERE id = $2", [subs.length, id]);
    let sent = 0;
    let failed = 0;
    for (const s of subs.slice(0, ms.dailyLimit)) {
      try {
        await sendMail(s.email, c.subject, html, `campaign:${id}`);
        await sql("UPDATE campaign_recipients SET status = 'sent', sent_at = now() WHERE campaign_id = $1 AND subscriber_id = $2", [id, Number(s.id)]);
        sent++;
      } catch (e) {
        await sql("UPDATE campaign_recipients SET status = 'failed', error = $1 WHERE campaign_id = $2 AND subscriber_id = $3", [
          e instanceof Error ? e.message : "Failed",
          id,
          Number(s.id),
        ]);
        failed++;
      }
    }
    await sql("UPDATE campaigns SET status = 'sent', sent_count = $1, failed_count = $2, sent_at = now(), updated_at = now() WHERE id = $3", [
      sent,
      failed,
      id,
    ]);
    revalidatePath("/admin/marketing");
    revalidatePath(`/admin/marketing/${id}`);
    return { ok: true, count: sent, message: `Sent to ${sent} subscriber${sent === 1 ? "" : "s"}${failed ? ` (${failed} failed)` : ""}.` };
  });
}

export async function pauseCampaignAction(id: number, pause: boolean): Promise<R> {
  return guardRun(async () => {
    await sql("UPDATE campaigns SET status = $1, updated_at = now() WHERE id = $2", [pause ? "paused" : "sending", id]);
    revalidatePath("/admin/marketing");
    revalidatePath(`/admin/marketing/${id}`);
    return { ok: true, message: pause ? "Paused." : "Sending again." };
  });
}

export async function duplicateCampaignAction(id: number): Promise<R> {
  return guardRun(async () => {
    const data = await getCampaignFull(id);
    if (!data) throw new Error("Campaign not found.");
    const c = data.campaign;
    const newId = await saveCampaign({
      name: `${c.name} (copy)`,
      subject: c.subject,
      previewText: c.preheader,
      bodyHtml: c.body,
    });
    await sql("UPDATE campaigns SET audience = $1 WHERE id = $2", [JSON.stringify(c.audience), Number(newId)]);
    await sql(
      "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
      [`campaign_meta:${newId}`, JSON.stringify({ products: c.products, buttonText: c.buttonText, buttonUrl: c.buttonUrl })],
    );
    revalidatePath("/admin/marketing");
    return { ok: true, id: Number(newId), message: "Copied." };
  });
}

export async function deleteCampaignAction(id: number): Promise<R> {
  return guardRun(async () => {
    await deleteCampaign(String(id));
    await sql("DELETE FROM settings WHERE key = $1", [`campaign_meta:${id}`]).catch(() => {});
    revalidatePath("/admin/marketing");
    return { ok: true, message: "Deleted." };
  });
}

export async function saveMarketingSettingsAction(s: MarketingSettings): Promise<R> {
  return guardRun(async () => {
    await saveMarketingSettings(s);
    revalidatePath("/admin/marketing");
    return { ok: true, message: "Saved." };
  });
}

export async function addSubscriberAction(email: string, name: string, consent: boolean): Promise<R> {
  return guardRun(async () => {
    if (!consent) throw new Error("Only add people who agreed to get offers by email.");
    await addSubscriber(email, name, "admin");
    revalidatePath("/admin/marketing");
    return { ok: true, message: "Added." };
  });
}

export async function unsubscribeAction(email: string): Promise<R> {
  return guardRun(async () => {
    await sql("UPDATE subscribers SET status = 'unsubscribed', updated_at = now() WHERE lower(email) = lower($1)", [email]);
    revalidatePath("/admin/marketing");
    return { ok: true, message: "Unsubscribed." };
  });
}

export async function syncCustomersAction(): Promise<R> {
  return guardRun(async () => {
    const rows = await sql<{ email: string; name: string }>(
      `SELECT DISTINCT lower(email) AS email, trim(concat(first_name, ' ', last_name)) AS name
         FROM customers
        WHERE accepts_marketing = true AND email IS NOT NULL AND email <> ''`,
    );
    let added = 0;
    for (const r of rows) {
      const res = await sql<{ id: string }>(
        `INSERT INTO subscribers (email, name, source, status)
         VALUES ($1, $2, 'customer', 'subscribed')
         ON CONFLICT (email) DO NOTHING
         RETURNING id::text`,
        [r.email, r.name],
      );
      if (res.length) added++;
    }
    revalidatePath("/admin/marketing");
    return {
      ok: true,
      count: added,
      message: added ? `${added} customer${added === 1 ? "" : "s"} who ticked "email me offers" added.` : "No new opted-in customers.",
    };
  });
}

export async function searchProductsAction(q: string): Promise<ProductCard[]> {
  try {
    await requirePerm("marketing");
    const term = String(q || "").trim().slice(0, 60);
    const rows = await sql<{ id: string; title: string; image: string; price: string | null }>(
      `SELECT p.id::text, p.title,
              COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image,
              (SELECT min(v.price)::text FROM variants v WHERE v.product_id = p.id) AS price
         FROM products p
        WHERE p.status = 'active' ${term ? "AND (p.title ILIKE $1 OR p.vendor ILIKE $1)" : ""}
        ORDER BY p.updated_at DESC LIMIT 12`,
      term ? [`%${term.replace(/[\\%_]/g, (m) => "\\" + m)}%`] : [],
    );
    return rows.map((r) => ({ id: r.id, title: r.title, image: r.image, price: parseFloat(r.price || "0") || 0 }));
  } catch {
    return [];
  }
}

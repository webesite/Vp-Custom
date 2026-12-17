"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";
import { sql } from "@/lib/db";

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const rows = await sql<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0]?.value ?? fallback;
}

async function putJson(key: string, value: unknown) {
  await sql(
    "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
    [key, JSON.stringify(value)]
  );
}

const cleanNum = (v: unknown) => {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new Error("Invalid number.");
  return Math.round(n * 100) / 100;
};

export async function saveSettingsTabAction(saveKey: string, payload: Record<string, unknown>): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("settings");

    if (saveKey === "inventory.save") {
      await putJson("inventory_tracked", Boolean(payload.trackInventory));
    } else if (saveKey === "settings") {
      const shop = await readJson<Record<string, unknown>>("shop", {});
      const moneyFormats = await readJson<Record<string, unknown>>("money_formats", {});
      const site = await readJson<Record<string, unknown>>("site_settings", {});

      const name = String(payload.name ?? shop.name ?? "").trim();
      if (name) shop.name = name;
      if (payload.homeTitle !== undefined) shop.homeTitle = String(payload.homeTitle || "").trim();
      if (payload.description !== undefined) shop.description = String(payload.description || "").trim();
      if (payload.email !== undefined) shop.email = String(payload.email || "").trim();
      if (payload.phone !== undefined) shop.phone = String(payload.phone || "").trim();
      if (payload.currency !== undefined) {
        const cur = String(payload.currency || "").trim().toUpperCase();
        if (!/^[A-Z]{3}$/.test(cur)) throw new Error("Currency must be a 3-letter code (e.g. AED).");
        shop.currency = cur;
      }

      if (payload.money !== undefined || payload.moneyWithCurrency !== undefined) {
        const money = String(payload.money ?? moneyFormats.money ?? "").trim();
        const moneyWithCurrency = String(payload.moneyWithCurrency ?? moneyFormats.moneyWithCurrency ?? "").trim();
        if (!money.includes("{{") || !moneyWithCurrency.includes("{{")) {
          throw new Error("Money formats must contain {{amount}}.");
        }
        await putJson("money_formats", { money, moneyWithCurrency });
      }

      await putJson("shop", shop);
      await putJson("site_settings", {
        ...site,
        announcements: Array.isArray(payload.announcements) ? payload.announcements : (site.announcements ?? []),
        phone: String(payload.phone ?? site.phone ?? ""),
        footerText: String(payload.footerText ?? site.footerText ?? ""),
      });
    } else if (saveKey === "checkout.save") {
      const site = await readJson<Record<string, unknown>>("site_settings", {});
      await putJson("checkout", {
        shippingFee: cleanNum(payload.deliveryFee),
        freeShippingOver: cleanNum(payload.freeShippingThreshold),
        minOrder: cleanNum(payload.minOrderAmount),
      });
      await putJson("site_settings", { ...site, checkout: payload });
    } else {
      const map: Record<string, string> = {
        "theme.save": "theme",
        "home.save": "home",
        "productPage.save": "productPage",
        "collectionPage.save": "collectionPage",
        "blogSettings.save": "blog",
        "pages.save": "pages",
        "ui.save": "ui",
      };
      const field = map[saveKey];
      if (!field) throw new Error(`Unknown settings key: ${saveKey}`);
      const site = await readJson<Record<string, unknown>>("site_settings", {});
      const nextSite: Record<string, unknown> = { ...site, [field]: payload };
      if (saveKey === "theme.save" && typeof payload.logoUrl === "string" && payload.logoUrl) {
        nextSite.logoUrl = payload.logoUrl;
      }
      await putJson("site_settings", nextSite);
    }

    await sql("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'settings.save', 'settings', $2)", [me.name, saveKey]);
    purge({ kind: "shop" });
    revalidatePath("/admin/settings");
    revalidatePath("/", "layout");
    return { ok: true, message: "Saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

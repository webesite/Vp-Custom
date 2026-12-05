"use server";

import { revalidatePath } from "next/cache";
import { tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";
import { SEO_PAGES, type SeoSettings } from "./lib";

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const cleanUrl = (v: unknown) => {
  const s = String(v ?? "").trim();
  return /^(\/|https:\/\/)[^\s"'<>]*$/.test(s) ? s.slice(0, 500) : "";
};

export async function saveSeoSettingsAction(input: SeoSettings): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("website");
    const pages: SeoSettings["pages"] = {};
    for (const { path } of SEO_PAGES) {
      const p = input?.pages?.[path] || {};
      const v = { title: clean(p.title, 120), description: clean(p.description, 320), image: cleanUrl(p.image) };
      if (v.title || v.description || v.image) pages[path] = v;
    }
    const value: SeoSettings = { pages, favicon: cleanUrl(input?.favicon), appleIcon: cleanUrl(input?.appleIcon) };
    await tx(async (c) => {
      await c.query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('seo_settings', $1::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        [JSON.stringify(value)],
      );
      await c.query(
        "INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'seo.save', 'settings', 'seo_settings', $2::jsonb)",
        [me.name, JSON.stringify(value)],
      );
    });
    purge({ kind: "shop" });
    revalidatePath("/admin/seo");
    revalidatePath("/", "layout");
    return { ok: true, message: "SEO saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

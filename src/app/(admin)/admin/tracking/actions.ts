"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { saveTracking, type TrackingConfig } from "@/lib/admin/extras";

export async function saveTrackingAction(cfg: TrackingConfig): Promise<{ ok: boolean; error?: string; message?: string; saved?: TrackingConfig }> {
  try {
    const me = await requirePerm("settings");
    const cleaned: TrackingConfig = {
      gaId: (cfg.gaId || "").trim(),
      gtmId: (cfg.gtmId || "").trim(),
      gscCode: (cfg.gscCode || "").trim(),
      metaPixelId: (cfg.metaPixelId || "").trim(),
      clarityId: (cfg.clarityId || "").trim(),
    };
    await saveTracking(cleaned, me.name);
    revalidatePath("/admin/tracking");
    revalidatePath("/", "layout");
    return { ok: true, saved: cleaned, message: "Saved. The website uses it within a minute — then press “Check on website”." };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Looks at the live home page and reports which tags are on it. */
export async function checkTrackingAction(v: TrackingConfig): Promise<{ ok: boolean; results?: Record<string, boolean>; error?: string }> {
  try {
    await requirePerm("settings");
    const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://vappods.ae").replace(/\/$/, "");
    const res = await fetch(`${site}/?vmcheck=${Date.now()}`, { cache: "no-store", headers: { "user-agent": "VapePods-tag-check" } });
    const html = await res.text();
    const has = (s: string) => !!s && html.includes(s);
    return {
      ok: true,
      results: {
        gaId: has(v.gaId),
        gtmId: has(v.gtmId),
        metaPixelId: has(v.metaPixelId),
        clarityId: has(v.clarityId),
        gscCode: has(v.gscCode),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach the website." };
  }
}

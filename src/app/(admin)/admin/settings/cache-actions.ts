"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";

/**
 * Drops every cached storefront page and query, so the shop shows exactly what is in the
 * database. Works on any host (Netlify, Vercel) and is not blocked by the site lock.
 */
export async function clearSiteCacheAction() {
  await requirePerm("settings");
  purge({ kind: "all" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=" + encodeURIComponent("Site cache cleared. The shop now shows the latest content."));
}

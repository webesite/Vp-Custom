"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { createRedirect, deleteRedirect } from "@/lib/admin/redirects";
import { purge } from "@/lib/admin/purge";

export async function addRedirectAction(path: string, target: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await requirePerm("settings");
    await createRedirect(path, target);
    purge({ kind: "redirect" });
    revalidatePath("/admin/redirects");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed." };
  }
}

export async function removeRedirectAction(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await requirePerm("settings");
    await deleteRedirect(id);
    purge({ kind: "redirect" });
    revalidatePath("/admin/redirects");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Delete failed." };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { changePassword, requireAdmin } from "@/lib/admin/auth";
import { changeStaffPassword, updateMyProfile } from "@/lib/admin/staff";
import { sql } from "@/lib/db";

type R = { ok: boolean; error?: string; message?: string };

export async function saveMyNameAction(name: string): Promise<R> {
  try {
    const me = await requireAdmin();
    const n = String(name || "").trim().slice(0, 80);
    if (!n) return { ok: false, error: "Please type a name." };
    await updateMyProfile(me, { name: n, email: me.email });
    revalidatePath("/admin", "layout");
    revalidatePath("/admin/account");
    return { ok: true, message: "Name saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function changeMyPasswordAction(current: string, next: string): Promise<R> {
  try {
    const me = await requireAdmin();
    if (!next || next.length < 8) return { ok: false, error: "New password: at least 8 characters." };
    if (me.isOwner) {
      await changePassword(current, next, me.sessionHash);
    } else {
      await changeStaffPassword(me, current, next);
    }
    return { ok: true, message: "Password changed. Other devices were logged out." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not change the password." };
  }
}

export async function logoutOtherDevicesAction(): Promise<R> {
  try {
    const me = await requireAdmin();
    if (me.sessionHash) {
      await sql("DELETE FROM push_subscriptions WHERE user_id = $1 AND session_hash IS NOT NULL AND session_hash IS DISTINCT FROM $2", [me.id, me.sessionHash]).catch(() => {});
      await sql("DELETE FROM admin_sessions WHERE user_id = $1 AND token_hash IS DISTINCT FROM $2", [me.id, me.sessionHash]);
    }
    revalidatePath("/admin/account");
    return { ok: true, message: "Logged out on your other devices." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not log out other devices." };
  }
}

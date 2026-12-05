"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { createStaff, deleteStaff, endAllSessions, updateStaff } from "@/lib/admin/staff";

type R = { ok: boolean; error?: string; message?: string; id?: string };

export async function saveStaffAction(input: {
  id?: string;
  name: string;
  email: string;
  password?: string;
  permissions: string[];
  active: boolean;
}): Promise<R> {
  try {
    const me = await requirePerm("owner");
    if (input.id) {
      await updateStaff(
        input.id,
        {
          name: input.name,
          email: input.email,
          password: input.password || undefined,
          permissions: input.permissions,
          active: input.active,
        },
        me.name,
      );
      revalidatePath("/admin/staff");
      return { ok: true, id: input.id, message: "Saved." };
    }
    const id = await createStaff(
      {
        name: input.name,
        email: input.email,
        password: input.password || "",
        permissions: input.permissions,
      },
      me.name,
    );
    if (!input.active) await updateStaff(id, { active: false }, me.name);
    revalidatePath("/admin/staff");
    return { ok: true, id, message: "Staff account created. Give them the email and password to log in." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function deleteStaffAction(id: string): Promise<R> {
  try {
    const me = await requirePerm("owner");
    await deleteStaff(id, me.name);
    revalidatePath("/admin/staff");
    return { ok: true, message: "Staff account deleted." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete." };
  }
}

export async function logoutEverywhereAction(id: string): Promise<R> {
  try {
    await requirePerm("owner");
    await endAllSessions(id);
    revalidatePath("/admin/staff");
    return { ok: true, message: "Logged out on every device." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not log out." };
  }
}

export async function endSessionAction(hash: string): Promise<R> {
  try {
    await requirePerm("owner");
    const h = String(hash || "");
    if (h) {
      await sql("DELETE FROM admin_sessions WHERE token_hash = $1", [h]);
      await sql("DELETE FROM push_subscriptions WHERE session_hash = $1", [h]).catch(() => {});
    }
    revalidatePath("/admin/staff");
    return { ok: true, message: "That login was ended." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not end session." };
  }
}

export async function removeDeviceAction(endpoint: string): Promise<R> {
  try {
    await requirePerm("owner");
    const ep = String(endpoint || "");
    if (ep) await sql("DELETE FROM push_subscriptions WHERE endpoint = $1", [ep]);
    revalidatePath("/admin/staff");
    return { ok: true, message: "Device removed." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not remove device." };
  }
}

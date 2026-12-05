"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { deleteCustomerV2, updateCustomerNote } from "@/lib/admin/customers-v2";

export async function saveCustomerNoteAction(id: string, note: string, tagsCsv: string) {
  try {
    const me = await requirePerm("customers.manage");
    const tags = tagsCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    await updateCustomerNote(id, note, tags, me.name);
    revalidatePath(`/admin/customers/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteCustomerAction(id: string) {
  try {
    const me = await requirePerm("customers.manage");
    await deleteCustomerV2(id, me.name);
    revalidatePath("/admin/customers");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

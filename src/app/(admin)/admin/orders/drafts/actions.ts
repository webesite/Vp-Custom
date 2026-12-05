"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { convertDraftOrder, createDraftOrder, deleteDraftOrder } from "@/lib/admin/order-workflow";

export async function createDraftAction(input: Parameters<typeof createDraftOrder>[0]) {
  try {
    await requirePerm("orders.manage");
    const id = await createDraftOrder(input);
    revalidatePath("/admin/orders/drafts");
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function convertDraftAction(id: string) {
  try {
    const me = await requirePerm("orders.manage");
    const orderId = await convertDraftOrder(id, me.name);
    revalidatePath("/admin/orders");
    revalidatePath("/admin/orders/drafts");
    return { ok: true, orderId };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteDraftAction(id: string) {
  try {
    await requirePerm("orders.manage");
    await deleteDraftOrder(id);
    revalidatePath("/admin/orders/drafts");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

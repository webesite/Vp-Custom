"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import {
  deleteOrder,
  getOrderDetail,
  saveOrderNote,
  setOrderStatus,
  setReturnStatus,
  type OrderStatus,
} from "@/lib/admin/order-workflow";

export async function getOrderQuick(id: string) {
  await requirePerm("orders.view");
  return getOrderDetail(id);
}

export async function changeOrderStatus(id: string, nextStatus: OrderStatus, note = ""): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("orders.manage");
    await setOrderStatus(id, nextStatus, me.name, note);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true, message: `Order updated to ${nextStatus}.` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function bulkChangeOrderStatus(ids: string[], nextStatus: OrderStatus): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("orders.manage");
    for (const id of ids) {
      await setOrderStatus(id, nextStatus, me.name);
    }
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return { ok: true, message: `Updated ${ids.length} order(s) to ${nextStatus}.` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function updateOrderNoteAction(id: string, note: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await requirePerm("orders.manage");
    await saveOrderNote(id, note, me.name);
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function updateReturnStatusAction(id: string, returnStatus: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await requirePerm("orders.manage");
    await setReturnStatus(id, returnStatus, me.name);
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteOrderAction(id: string): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("orders.delete");
    await deleteOrder(id, me.name);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return { ok: true, message: "Order deleted." };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteOrdersAction(ids: string[]): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("orders.delete");
    for (const id of ids) await deleteOrder(id, me.name);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return { ok: true, message: `Deleted ${ids.length} order(s).` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

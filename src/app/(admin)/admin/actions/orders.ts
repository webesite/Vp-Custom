"use server";
import { runAdminAction, safeBack, fstr, fbool, tagsFrom } from "@/lib/admin/action";
import { audit, legacyId } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";
import { updateOrderNoteTags, markOrderPaid, fulfillOrder, cancelOrder } from "@/lib/admin/orders";
import { updateCustomerNoteTags } from "@/lib/admin/customers";

const back = (fd: FormData) => safeBack(fd.get("back"), "/admin/orders");

export async function saveOrderNoteAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    await updateOrderNoteTags(fstr(fd, "id"), fstr(fd, "note"), tagsFrom(fstr(fd, "tags")));
    return "Order updated.";
  });
}

export async function markOrderPaidAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    await markOrderPaid(fstr(fd, "id"));
    await audit("order.paid", "order", legacyId(fstr(fd, "id")));
    return "Order marked as paid.";
  });
}

export async function fulfillOrderAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    const ids = fd.getAll("fulfillmentOrderId").map(String).filter(Boolean);
    if (!ids.length) throw new Error("Nothing left to fulfil.");
    await fulfillOrder(ids);
    await audit("order.fulfilled", "order", legacyId(fstr(fd, "id")));
    return "Order marked as fulfilled.";
  });
}

const REASONS = ["CUSTOMER", "DECLINED", "FRAUD", "INVENTORY", "STAFF", "OTHER"];
export async function cancelOrderAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    const reason = fstr(fd, "reason");
    if (!REASONS.includes(reason)) throw new Error("Pick a reason.");
    if (fstr(fd, "confirm") !== "CANCEL") throw new Error("Type CANCEL to confirm.");
    const restock = fbool(fd, "restock");
    await cancelOrder(fstr(fd, "id"), { reason, restock });
    await audit("order.cancelled", "order", legacyId(fstr(fd, "id")), { reason, restock });
    if (restock) purge({ kind: "product" });
    return `Order cancelled${restock ? " and items restocked" : ""}.`;
  });
}

export async function saveCustomerNoteAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/customers"), async () => {
    await updateCustomerNoteTags(fstr(fd, "id"), fstr(fd, "note"), tagsFrom(fstr(fd, "tags")));
    return "Customer updated.";
  });
}

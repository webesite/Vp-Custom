import type { OrderListItem, OrderStatus } from "@/lib/admin/order-workflow";

export type WaKind = "confirm" | "shipped" | "delivered" | "plain";

export const WA_LABEL: Record<WaKind, string> = {
  confirm: "Ask to confirm",
  shipped: "On the way",
  delivered: "Thank after delivery",
  plain: "Message",
};

export function waKindFor(status: OrderStatus): WaKind {
  if (status === "new") return "confirm";
  if (status === "shipped") return "shipped";
  if (status === "delivered") return "delivered";
  return "plain";
}

export function waLink(phone: string, kind: WaKind, order: Pick<OrderListItem, "name" | "total" | "currency" | "customer">): string | null {
  let d = (phone || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "971" + d.slice(1);
  if (d.length < 7) return null;

  const msg =
    kind === "confirm"
      ? `Hi ${order.customer}, thank you for your order ${order.name} (${order.currency} ${order.total}) on Vape Pods. Please confirm your delivery details.`
      : kind === "shipped"
        ? `Hi ${order.customer}, your Vape Pods order ${order.name} is on the way!`
        : kind === "delivered"
          ? `Hi ${order.customer}, thank you for shopping with Vape Pods! Your order ${order.name} has been delivered.`
          : `Hi ${order.customer}, regarding your Vape Pods order ${order.name}:`;

  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
}

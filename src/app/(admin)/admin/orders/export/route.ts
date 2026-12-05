import { requirePerm } from "@/lib/admin/auth";
import { listOrders } from "@/lib/admin/order-workflow";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
const row = (...v: unknown[]) => v.map(cell).join(",");

export async function GET(req: Request) {
  try {
    await requirePerm("orders.view");
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const status = new URL(req.url).searchParams.get("status") || "all";
  const { orders } = await listOrders({ status, limit: 200 });
  const lines = [row("Order", "Date (UAE)", "Status", "Customer", "Phone", "City", "Items", "Total", "Currency")];
  for (const o of orders) {
    lines.push(
      row(
        o.name,
        new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }),
        o.status,
        o.customer,
        o.phone,
        o.city,
        o.items,
        o.total,
        o.currency,
      ),
    );
  }
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vappods-orders-${status}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

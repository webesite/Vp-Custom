import { requirePerm } from "@/lib/admin/auth";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getPeriodReport, periodOrders } from "@/lib/admin/reports";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
const row = (...v: unknown[]) => v.map(cell).join(",");
const aed = (x: number) => x.toFixed(2);
const pct = (now: number, before: number) => (before ? `${Math.round(((now - before) / before) * 100)}%` : now ? "new" : "0%");

export async function GET(req: Request) {
  try {
    await requirePerm("reports");
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const sp = new URL(req.url).searchParams;
  const thisYear = Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Dubai", year: "numeric" }));
  const year = Math.min(thisYear + 1, Math.max(2015, parseInt(sp.get("year") || "", 10) || thisYear));
  const m = parseInt(sp.get("month") || "", 10);
  const month = m >= 1 && m <= 12 ? m : null;

  const r = await getPeriodReport(year, month);
  const orders = await periodOrders(r.from, r.to);
  const L: string[] = [];
  L.push(row(`${ADMIN_BRAND.fullName} — sales report ${r.label}`));
  L.push(row(`Generated ${new Date().toLocaleString("en-GB", { timeZone: "Asia/Dubai" })} (UAE time).`));
  L.push("");
  L.push(row("Summary", r.label, r.prev.label, "Change"));
  L.push(row("Sales (AED)", aed(r.sales), aed(r.prev.sales), pct(r.sales, r.prev.sales)));
  L.push(row("Orders", r.orders, r.prev.orders, pct(r.orders, r.prev.orders)));
  L.push(row("Average order (AED)", aed(r.avgOrder), aed(r.prev.orders ? r.prev.sales / r.prev.orders : 0), ""));
  L.push(row("Items sold", r.itemsSold, r.prev.itemsSold, pct(r.itemsSold, r.prev.itemsSold)));
  L.push(row("Cash collected — delivered (AED)", aed(r.delivered), aed(r.prev.delivered), pct(r.delivered, r.prev.delivered)));
  L.push(row("Still to collect — confirmed + shipped (AED)", aed(r.toCollect), aed(r.prev.toCollect), ""));
  L.push(row("Cancelled / returned orders", r.lostOrders, r.prev.lostOrders, ""));
  L.push(row("New customers", r.newCustomers, r.prev.newCustomers, pct(r.newCustomers, r.prev.newCustomers)));
  L.push("");
  L.push(row(month ? "Day" : "Month", "Orders", "Sales (AED)", "Delivered (AED)", "Cancelled / returned"));
  for (const x of r.rows) L.push(row(x.label, x.orders, aed(x.sales), aed(x.delivered), x.lost));
  L.push("");
  L.push(row("Best-selling products", "Qty", "Sales (AED)"));
  for (const p of r.topProducts) L.push(row(p.title, p.qty, aed(p.revenue)));
  L.push("");
  L.push(row("Orders", "Date (UAE)", "Status", "Customer", "Phone", "City", "Items", "Products", "Total (AED)"));
  for (const o of orders) {
    L.push(row(o.name, new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }), o.status, o.customer, o.phone, o.city, o.items, o.products, o.total));
  }

  return new Response("\uFEFF" + L.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vappods-report-${year}${month ? `-${String(month).padStart(2, "0")}` : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

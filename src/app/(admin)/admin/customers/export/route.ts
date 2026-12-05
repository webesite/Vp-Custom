import { requirePerm } from "@/lib/admin/auth";
import { listCustomersV2 } from "@/lib/admin/customers-v2";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
const row = (...v: unknown[]) => v.map(cell).join(",");

export async function GET() {
  try {
    await requirePerm("customers.manage");
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const list = await listCustomersV2({ limit: 5000 });
  const lines = [row("ID", "Name", "Email", "Phone", "City", "Orders", "Total Spent (AED)", "Marketing", "Created")];
  for (const c of list) {
    lines.push(row(c.id, c.name, c.email, c.phone, c.city, c.ordersCount, c.totalSpent.toFixed(2), c.acceptsMarketing ? "Yes" : "No", c.createdAt));
  }
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vappods-customers.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

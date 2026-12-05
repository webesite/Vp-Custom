import { requirePerm } from "@/lib/admin/auth";
import { listSubscribers } from "@/lib/admin/marketing";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  try {
    await requirePerm("marketing");
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const subs = await listSubscribers();
  const lines = [[cell("Email"), cell("Name"), cell("Status"), cell("Source"), cell("Created")].join(",")];
  for (const s of subs) {
    lines.push([cell(s.email), cell(s.name), cell(s.status), cell(s.source), cell(s.createdAt)].join(","));
  }
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vappods-subscribers.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

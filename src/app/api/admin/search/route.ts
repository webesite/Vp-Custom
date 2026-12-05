import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { searchProductRefs } from "@/lib/admin/products";
import { searchCollectionRefs } from "@/lib/admin/collections";
import { listMetaobjects } from "@/lib/admin/metaobjects";
import { searchFileRefs } from "@/lib/admin/files";

/** Reference picker search (admin session required). */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").trim().slice(0, 100);
  const kind = p.get("kind");
  try {
    if (kind === "product") {
      const rows = await searchProductRefs(q);
      return NextResponse.json(rows.map((r) => ({ id: r.id, label: r.title, sub: r.handle })));
    }
    if (kind === "collection") {
      const rows = await searchCollectionRefs(q);
      return NextResponse.json(rows.map((r) => ({ id: r.id, label: r.title, sub: r.handle })));
    }
    if (kind === "metaobject") {
      const type = p.get("def") ?? "";
      if (!type) return NextResponse.json([]);
      const { rows } = await listMetaobjects(type, { query: q || undefined, first: 30 });
      return NextResponse.json(rows.map((r) => ({ id: r.id, label: r.displayName, sub: r.handle })));
    }
    if (kind === "file") return NextResponse.json(await searchFileRefs(q));
    return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

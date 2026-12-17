import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, adminForToken } from "@/lib/admin/auth";
import { can } from "@/lib/admin/staff";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const me = await adminForToken(token);
    if (!me) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    if (!can(me, "catalog") && !can(me, "website")) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    const rows = q
      ? await sql<{ id: string; filename: string; alt: string }>(
          "SELECT id, filename, COALESCE(alt, '') AS alt FROM files WHERE filename ILIKE $1 OR COALESCE(alt, '') ILIKE $1 ORDER BY id DESC LIMIT 60",
          [`%${q}%`],
        )
      : await sql<{ id: string; filename: string; alt: string }>(
          "SELECT id, filename, COALESCE(alt, '') AS alt FROM files ORDER BY id DESC LIMIT 60",
        );
    return NextResponse.json({
      ok: true,
      items: rows
        .filter((r) => /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(r.filename))
        .map((r) => ({ id: String(r.id), filename: r.filename, alt: r.alt, url: `/media/${r.filename}` })),
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}

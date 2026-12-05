import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, adminForToken } from "@/lib/admin/auth";
import { can } from "@/lib/admin/staff";
import { saveUpload } from "@/lib/admin/files";
import { gid } from "@/lib/db";
import { purge } from "@/lib/admin/purge";

export async function POST(req: Request) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const me = await adminForToken(token);
    if (!me) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    if (!can(me, "catalog") && !can(me, "website")) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
    const fd = await req.formData();
    const file = fd.get("file");
    if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
      return NextResponse.json({ ok: false, error: "No file provided" }, { status: 400 });
    }
    const alt = String(fd.get("alt") || "");
    const id = await saveUpload(file as File, alt);
    const { sqlOne } = await import("@/lib/db");
    const row = await sqlOne<{ filename: string }>("SELECT filename FROM files WHERE id = $1", [id]);
    purge({ kind: "all" });
    return NextResponse.json({
      ok: true,
      id: String(id),
      gid: gid("MediaImage", id),
      url: row ? `/media/${row.filename}` : "",
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}

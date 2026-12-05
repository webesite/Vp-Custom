import { NextResponse } from "next/server";

const PASS = process.env.SITE_LOCK_PASSWORD || "webestone";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { password?: string };
    if ((body.password || "").trim() !== PASS) {
      return NextResponse.json({ ok: false, error: "Incorrect password." }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set("vp_site_unlock", PASS, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
}

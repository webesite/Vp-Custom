import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, adminForToken } from "@/lib/admin/auth";
import { allowedPath, homeFor } from "@/lib/admin/staff";

const SITE_LOCK_PASS = process.env.SITE_LOCK_PASSWORD || "webestone";

function withNoIndex(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
      return withNoIndex(NextResponse.next());
    }
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    const me = await adminForToken(token);
    if (!me) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return withNoIndex(NextResponse.redirect(url));
    }
    if (!allowedPath(me, pathname)) {
      const url = req.nextUrl.clone();
      url.pathname = homeFor(me);
      return withNoIndex(NextResponse.redirect(url));
    }
    return withNoIndex(NextResponse.next());
  }

  if (pathname === "/unlock" || pathname.startsWith("/api/unlock")) {
    return withNoIndex(NextResponse.next());
  }

  const unlocked = req.cookies.get("vp_site_unlock")?.value === SITE_LOCK_PASS;
  if (!unlocked) {
    if (pathname.startsWith("/api/")) {
      return withNoIndex(NextResponse.json({ ok: false, error: "Password required" }, { status: 401 }));
    }
    const url = req.nextUrl.clone();
    url.pathname = "/unlock";
    url.searchParams.set("next", pathname + req.nextUrl.search);
    return withNoIndex(NextResponse.redirect(url));
  }

  return withNoIndex(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|media/).*)"],
};

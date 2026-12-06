import { NextResponse, type NextRequest } from "next/server";

const ADMIN_SESSION_COOKIE = "vp_admin_session";
const SITE_LOCK_PASS = process.env.SITE_LOCK_PASSWORD ?? "";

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
    const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return withNoIndex(NextResponse.redirect(url));
    }
    return withNoIndex(NextResponse.next());
  }

  // The admin API checks the admin session itself; the storefront lock must not block admin login/uploads.
  if (pathname === "/unlock" || pathname.startsWith("/api/unlock") || pathname.startsWith("/api/admin-panel")) {
    return withNoIndex(NextResponse.next());
  }

  const unlocked = !SITE_LOCK_PASS || req.cookies.get("vp_site_unlock")?.value === SITE_LOCK_PASS;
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

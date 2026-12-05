import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { env } from "@/core/config/env";
import { purge, type PurgeScope } from "@/lib/admin/purge";

/**
 * GET /api/revalidate?secret=REVALIDATE_SECRET[&scope=all|theme|product|…][&handle=x]
 * — manual cache purge (e.g. after editing the database directly).
 * Admin panel saves purge automatically.
 */

const SCOPES = new Set(["all", "theme", "product", "collection", "metaobject", "menu", "page", "blog", "shop", "redirect"]);

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const secret = q.get("secret") ?? "";
  const ok = env.REVALIDATE_SECRET && secret.length === env.REVALIDATE_SECRET.length && crypto.timingSafeEqual(Buffer.from(secret), Buffer.from(env.REVALIDATE_SECRET));
  if (!ok) return NextResponse.json({ error: "Invalid secret" }, { status: 401 });
  const kind = q.get("scope") ?? "all";
  if (!SCOPES.has(kind)) return NextResponse.json({ error: "Unknown scope" }, { status: 400 });
  const handle = q.get("handle") ?? undefined;
  const tags = purge(kind === "product" || kind === "collection" ? ({ kind, handle } as PurgeScope) : ({ kind } as PurgeScope));
  return NextResponse.json({ revalidated: true, tags });
}

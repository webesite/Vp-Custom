import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  COOKIE_OPTS,
  SESSION_COOKIE,
  adminForToken,
  endSession,
  getAuthState,
  login,
  setupPassword,
} from "@/lib/admin/auth";
import { can } from "@/lib/admin/staff";
import { bulkUpdateProducts, createQuickProduct, updateVariantStock } from "@/lib/admin/products-v2";
import { pushConfigured, removePushSubscription, savePushSubscription, vapidPublicKey } from "@/lib/admin/push";

async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function GET() {
  try {
    const token = await sessionToken();
    const state = await getAuthState(token);
    const me = state.authed ? await adminForToken(token) : null;
    return NextResponse.json({
      ok: true,
      configured: state.configured,
      setupNeeded: state.setupNeeded,
      authed: state.authed,
      pushConfigured: pushConfigured(),
      vapidPublicKey: me ? vapidPublicKey() : "",
      user: me ? { id: me.id, name: me.name, email: me.email, isOwner: me.isOwner, perms: me.perms } : null,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || "");

    if (action === "setup") {
      const token = await setupPassword(String(body.code || ""), String(body.password || ""), {
        ua: req.headers.get("user-agent") || "",
        ip: req.headers.get("x-forwarded-for") || "",
      });
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, token, COOKIE_OPTS);
      return res;
    }

    if (action === "login") {
      const token = await login(String(body.password || ""), String(body.email || ""), {
        ua: req.headers.get("user-agent") || "",
        ip: req.headers.get("x-forwarded-for") || "",
      });
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, token, COOKIE_OPTS);
      return res;
    }

    if (action === "logout") {
      await endSession(await sessionToken());
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, "", { ...COOKIE_OPTS, maxAge: 0 });
      return res;
    }

    const me = await adminForToken(await sessionToken());
    if (!me) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    if (action === "push.subscribe") {
      const sub = body.subscription as { endpoint?: string; keys?: Record<string, string> } | undefined;
      if (!sub?.endpoint) return NextResponse.json({ ok: false, error: "Invalid subscription" }, { status: 400 });
      await savePushSubscription({ endpoint: sub.endpoint, keys: sub.keys ?? {} }, me.id, me.sessionHash);
      return NextResponse.json({ ok: true });
    }

    if (action === "push.unsubscribe") {
      const endpoint = String(body.endpoint || "");
      if (endpoint) await removePushSubscription(endpoint);
      return NextResponse.json({ ok: true });
    }

    if (action === "product.create") {
      if (!can(me, "catalog")) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      const id = await createQuickProduct(
        {
          title: String(body.title || ""),
          handle: body.handle ? String(body.handle) : undefined,
          status: (body.status as "active" | "draft" | "archived") || "draft",
          vendor: body.vendor ? String(body.vendor) : undefined,
          productType: body.productType ? String(body.productType) : undefined,
          bodyHtml: body.bodyHtml ? String(body.bodyHtml) : undefined,
          price: body.price !== undefined ? Number(body.price) : 0,
          compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
          sku: body.sku ? String(body.sku) : undefined,
          inventoryQty: body.inventoryQty !== undefined ? Number(body.inventoryQty) : 10,
          collectionIds: Array.isArray(body.collectionIds) ? body.collectionIds.map(Number).filter(Boolean) : undefined,
          fileIds: Array.isArray(body.fileIds) ? body.fileIds.map(Number).filter(Boolean) : undefined,
        },
        me.name,
      );
      return NextResponse.json({ ok: true, id });
    }

    if (action === "product.delete") {
      if (!can(me, "catalog")) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      const { sql } = await import("@/lib/db");
      const { purge } = await import("@/lib/admin/purge");
      await sql("DELETE FROM products WHERE id = $1", [Number(body.id)]);
      purge({ kind: "product" });
      return NextResponse.json({ ok: true });
    }

    if (action === "stock.bulk") {
      if (!can(me, "catalog")) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      const updates = Array.isArray(body.updates) ? body.updates : [];
      await updateVariantStock(
        updates.map((u: Record<string, unknown>) => ({
          variantId: Number(u.variantId),
          inventoryQty: Number(u.inventoryQty),
          price: u.price !== undefined ? Number(u.price) : undefined,
          sku: u.sku !== undefined ? String(u.sku) : undefined,
        })),
        me.name,
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "products.bulk") {
      if (!can(me, "catalog")) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      const rows = Array.isArray(body.rows) ? body.rows : [];
      await bulkUpdateProducts(
        rows.map((r: Record<string, unknown>) => ({
          id: Number(r.id),
          title: r.title !== undefined ? String(r.title) : undefined,
          status: r.status !== undefined ? String(r.status) : undefined,
          vendor: r.vendor !== undefined ? String(r.vendor) : undefined,
          productType: r.productType !== undefined ? String(r.productType) : undefined,
        })),
        me.name,
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}

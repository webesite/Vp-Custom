import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { addLines, createCart, getCart, removeLines, updateLines, updateNote, type Cart, type LineInput } from "@/lib/data/cart";

const COOKIE = "vp_cart";
const cookieOpts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14 };

function respond(cart: Cart | null) {
  const res = NextResponse.json({ cart });
  if (cart) res.cookies.set(COOKIE, cart.id, cookieOpts);
  else res.cookies.delete(COOKIE);
  return res;
}

export async function GET() {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return NextResponse.json({ cart: null });
  try {
    return respond(await getCart(id));
  } catch {
    return respond(null);
  }
}

type Body =
  | { action: "add"; lines: LineInput[] }
  | { action: "update"; lineId: string; quantity: number }
  | { action: "remove"; lineId: string }
  | { action: "note"; note: string };

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const id = (await cookies()).get(COOKIE)?.value;
  try {
    if (body.action === "add") {
      const lines = body.lines.filter((l) => l.merchandiseId && l.quantity > 0).map((l) => ({
        ...l,
        merchandiseId: l.merchandiseId.startsWith("gid://") ? l.merchandiseId : `gid://vappods/ProductVariant/${l.merchandiseId}`,
      }));
      if (!lines.length) return NextResponse.json({ error: "No items" }, { status: 400 });
      let cart = id ? await getCart(id).catch(() => null) : null;
      cart = cart ? await addLines(cart.id, lines) : await createCart(lines);
      return respond(cart);
    }
    if (!id) return NextResponse.json({ error: "No cart" }, { status: 400 });
    if (body.action === "update") {
      return respond(body.quantity <= 0 ? await removeLines(id, [body.lineId]) : await updateLines(id, [{ id: body.lineId, quantity: body.quantity }]));
    }
    if (body.action === "remove") return respond(await removeLines(id, [body.lineId]));
    if (body.action === "note") return respond(await updateNote(id, body.note.slice(0, 1000)));
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}

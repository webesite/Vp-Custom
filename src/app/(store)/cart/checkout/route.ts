import { NextResponse } from "next/server";

/** `/cart/checkout` (drawer link) and the cart page's checkout form → our cash-on-delivery checkout. */
function toCheckout(req: Request) {
  return NextResponse.redirect(new URL("/checkout", req.url), 303);
}

export const GET = toCheckout;
export const POST = toCheckout;

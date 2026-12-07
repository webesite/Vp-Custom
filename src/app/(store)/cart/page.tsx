import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTemplate, resolveSections } from "@/lib/theme/store";
import { getCart } from "@/lib/data/cart";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { cartJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = { title: { absolute: "Your Shopping Cart" }, robots: { index: false } };

/** templates/cart.json — the cart is read per request from the vp_cart cookie. */
export default async function CartRoute() {
  const id = (await cookies()).get("vp_cart")?.value;
  const cart = id ? await getCart(id).catch(() => null) : null;
  const template = await getTemplate("cart");
  return (
    <>
      <JsonLd data={await cartJsonLd()} />
      <PageTransition key="cart">
        <SectionRenderer sections={await resolveSections(template)} template="cart" ctx={{ cart, path: "/cart" }} />
      </PageTransition>
    </>
  );
}

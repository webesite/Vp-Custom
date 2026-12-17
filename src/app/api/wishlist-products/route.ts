import { NextRequest, NextResponse } from "next/server";
import { getProductsByHandles } from "@/lib/data/products";
import { getShop } from "@/lib/data/shop";
import { cardNeedsChoice, cardStrengths } from "@/components/product/ProductCard";

/**
 * wishlist.liquid fetched `/products/<handle>.js` for each saved handle; this returns the same data
 * in one call. Handles that no longer resolve are listed in `missing` so the page can drop them.
 * GET /api/wishlist-products?handles=a,b,c
 */
export async function GET(req: NextRequest) {
  const handles = (req.nextUrl.searchParams.get("handles") ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter((h) => /^[a-z0-9][a-z0-9-]{0,200}$/i.test(h))
    .slice(0, 100);
  const [products, shop] = await Promise.all([getProductsByHandles(handles), getShop()]);
  const found = new Set(products.map((p) => p.handle));
  return NextResponse.json({
    currency: shop.currency,
    missing: handles.filter((h) => !found.has(h)),
    products: products.map((p) => ({
      handle: p.handle,
      title: p.title,
      url: p.url,
      image: p.image?.url ?? null,
      price: p.variant?.price ?? p.price,
      compareAtPrice: p.variant?.compareAtPrice ?? p.compareAtPrice,
      available: p.variant?.available ?? false,
      variantId: p.variant?.id ?? null,
      needsChoice: cardNeedsChoice(p),
      choice: p.choice,
      strengths: cardStrengths(p),
    })),
  });
}

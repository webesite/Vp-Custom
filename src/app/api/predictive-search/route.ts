import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";

/** Replaces Shopify's `/search/suggest?section_id=predictive-search` (sections/predictive-search.liquid). */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 8, 1), 10);
  if (!q) return NextResponse.json({ terms: "", products: [] });
  const [products, fmt] = await Promise.all([searchProducts(q, limit), getMoneyFormats()]);
  return NextResponse.json({
    terms: q,
    products: products.map((p) => ({
      url: p.url,
      title: p.title,
      type: p.productType,
      image: p.image ? `${p.image.url}${p.image.url.includes("?") ? "&" : "?"}width=96` : null,
      price: formatMoney(p.price, fmt.money),
    })),
  });
}

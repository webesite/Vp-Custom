import { NextRequest, NextResponse } from "next/server";
import { formatArticleDate, getBlogArticlesPage } from "@/lib/data/blog";

/** Next page of articles for the blog slider (replaces Shopify's section_id pagination fetch). */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const blog = sp.get("blog") || "";
  const first = Math.min(Math.max(Number(sp.get("first")) || 3, 1), 50);
  const after = sp.get("after");
  if (!blog) return NextResponse.json({ error: "blog required" }, { status: 400 });
  const page = await getBlogArticlesPage(blog, first, after);
  if (!page) return NextResponse.json({ articles: [], nextCursor: null });
  return NextResponse.json({ articles: page.articles.map((a) => ({ ...a, date: formatArticleDate(a.publishedAt) })), nextCursor: page.nextCursor });
}

import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getArticle, listBlogs } from "@/lib/admin/content";
import { guard } from "@/lib/admin/guard";
import { productOptionsLite } from "../../content/lib";
import { readAuthors } from "../authors/lib";
import { PostForm, type PostValues } from "../post-form";

export const dynamic = "force-dynamic";
export const metadata = { title: `Blog post | ${ADMIN_BRAND.adminTitle}` };

const parseList = (v: string | undefined): string[] => {
  try {
    const x: unknown = JSON.parse(v || "[]");
    return Array.isArray(x) ? x.map(String) : [];
  } catch {
    return [];
  }
};

export default async function BlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await guard();
  const { id } = await params;
  const saved = (await searchParams).saved || "";
  const isNew = id === "new";
  if (!isNew && !/^\d+$/.test(id)) notFound();

  const [art, blogs, products, authors, catRows] = await Promise.all([
    isNew ? Promise.resolve(null) : getArticle(id),
    listBlogs(),
    productOptionsLite(),
    readAuthors(),
    sql<{ value: string }>(
      "SELECT DISTINCT value FROM metafields WHERE owner_type = 'article' AND namespace = 'vm' AND key = 'category' AND value <> '' ORDER BY value",
    ).catch(() => []),
  ]);

  if (!isNew && !art) notFound();

  const mf: Record<string, string> = {};
  for (const m of art?.metafields ?? []) {
    if (m.namespace === "vm") mf[m.key] = m.value;
  }

  const defaultBlog = blogs[0] ?? { id: "1", handle: "news" };
  const blogId = Number(art?.blogId || defaultBlog.id);
  const blogHandle = art?.blog || defaultBlog.handle;

  const initial: PostValues = {
    title: art?.title || "",
    handle: art?.handle || "",
    body: art?.bodyHtml || "",
    summary: art?.excerptHtml || "",
    tags: (art?.tags ?? []).join(", "),
    author: art?.author || "Vape Pods Team",
    isPublished: art ? art.publishedAt !== null : false,
    publishDate: art?.publishedAt ? art.publishedAt.slice(0, 10) : "",
    imageUrl: art?.image || "",
    category: mf.category || "",
    quickAnswer: mf.quick_answer || "",
    productSlugs: parseList(mf.product_slugs),
    authorId:
      mf.author_id ||
      authors.find((a) => a.name.toLowerCase() === String(art?.author || "").toLowerCase())?.id ||
      "",
    seoTitle: art?.seo.title || "",
    seoDescription: art?.seo.description || "",
  };

  return (
    <PostForm
      key={`${id}:${saved}`}
      id={art?.legacyId}
      blogId={blogId}
      blogHandle={blogHandle}
      initial={initial}
      categories={catRows.map((c) => c.value)}
      authors={authors.map((a) => ({ id: a.id, name: a.name, role: a.role }))}
      products={products.filter((p) => p.status === "ACTIVE").map((p) => ({ handle: p.handle, title: p.title }))}
    />
  );
}

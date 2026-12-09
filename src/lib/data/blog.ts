import "server-only";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { mediaUrl } from "./media";
import { truncateWordsLiquid as truncateWords } from "@/lib/liquid";

export type ArticleCard = {
  url: string; title: string; image: { url: string; alt: string; width?: number; height?: number } | null; publishedAt: string; tags: string[];
  readMinutes: number; excerpt: string; category: string;
};

type ArticleRow = {
  handle: string; title: string; published_at: string; tags: string[]; body_html: string; excerpt_html: string;
  filename: string | null; image_alt: string; width: number | null; height: number | null; blog_handle: string;
};

const ARTICLE_SELECT = `
  SELECT a.handle, a.title, a.published_at, a.tags, a.body_html, a.excerpt_html, a.image_alt, f.filename, f.width, f.height, b.handle AS blog_handle
    FROM articles a JOIN blogs b ON b.id = a.blog_id LEFT JOIN files f ON f.id = a.image_file_id`;
const PUBLISHED = "a.published_at IS NOT NULL AND a.published_at <= now()";

/** snippets/blog-article-card.liquid computed fields */
function toArticleCard(a: ArticleRow): ArticleCard {
  const words = a.body_html.split(" ").length;
  const read = Math.max(1, Math.floor(words / 200));
  return {
    url: `/blogs/${a.blog_handle}/${a.handle}`,
    title: a.title,
    image: a.filename ? { url: mediaUrl(a.filename), alt: a.image_alt ?? "", width: a.width ?? undefined, height: a.height ?? undefined } : null,
    publishedAt: new Date(a.published_at).toISOString(),
    tags: a.tags,
    readMinutes: read,
    excerpt: truncateWords((a.excerpt_html || a.body_html).replace(/<[^>]*>/g, ""), 24),
    category: a.tags[0] || "Article",
  };
}

/** A page of a blog's articles, newest first. The cursor is an offset. */
export const getBlogArticlesPage = cached(
  async (blogHandle: string, first: number, after?: string | null) => {
    const blog = (await sql<{ id: string; handle: string }>("SELECT id, handle FROM blogs WHERE handle = $1", [blogHandle]))[0];
    if (!blog) return null;
    const offset = Math.max(0, Number(after) || 0);
    const rows = await sql<ArticleRow>(`${ARTICLE_SELECT} WHERE a.blog_id = $1 AND ${PUBLISHED} ORDER BY a.published_at DESC, a.id DESC OFFSET $2 LIMIT $3`, [blog.id, offset, first + 1]);
    return {
      blogUrl: `/blogs/${blog.handle}`,
      articles: rows.slice(0, first).map(toArticleCard),
      nextCursor: rows.length > first ? String(offset + first) : null,
    };
  },
  "blog-page",
  [TAGS.blogs],
);

/** First blog of the shop (Liquid `for shop_blog in blogs … break`). */
export const getFirstBlogHandle = cached(
  async (): Promise<string | null> => (await sql<{ handle: string }>("SELECT handle FROM blogs ORDER BY id LIMIT 1"))[0]?.handle ?? null,
  "first-blog",
  [TAGS.blogs],
);

/** article_list values look like "blog-handle/article-handle". */
export const getArticlesByRefs = cached(
  async (refs: string[]): Promise<ArticleCard[]> => {
    const pairs = refs.map((r) => r.replace(/^shopify:\/\/(articles|blogs)\//, "").split("/")).filter(([b, h]) => b && h);
    if (!pairs.length) return [];
    const rows = await sql<ArticleRow>(
      `${ARTICLE_SELECT} WHERE ${PUBLISHED} AND (b.handle || '/' || a.handle) = ANY($1::text[])`,
      [pairs.map(([b, h]) => `${b}/${h}`)],
    );
    const by = new Map(rows.map((r) => [`${r.blog_handle}/${r.handle}`, r]));
    return pairs.map(([b, h]) => by.get(`${b}/${h}`)).filter((r): r is ArticleRow => Boolean(r)).map(toArticleCard);
  },
  "articles-by-refs",
  [TAGS.blogs],
);

/** `date: '%b %d, %Y'` in the shop timezone (Asia/Dubai). */
export function formatArticleDate(iso: string) {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dubai", month: "short", day: "2-digit", year: "numeric" }).format(new Date(iso));
}

/** Published articles by one author (byline match, case-insensitive), newest first, plus their total. */
export const getAuthorArticles = cached(
  async (author: string, limit: number): Promise<{ total: number; articles: ArticleCard[] }> => {
    const name = author.trim();
    if (!name) return { total: 0, articles: [] };
    const where = `${PUBLISHED} AND lower(trim(a.author)) = lower($1)`;
    const [count, rows] = await Promise.all([
      sql<{ n: string }>(`SELECT count(*)::text AS n FROM articles a WHERE ${where}`, [name]),
      sql<ArticleRow>(`${ARTICLE_SELECT} WHERE ${where} ORDER BY a.published_at DESC, a.id DESC LIMIT $2`, [name, limit]),
    ]);
    return { total: Number(count[0]?.n ?? 0), articles: rows.map(toArticleCard) };
  },
  "author-articles",
  [TAGS.blogs],
);

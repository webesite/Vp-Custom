import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { mediaUrl } from "./media";
import { resolveMetafields } from "./metafields";
import { productRefHandles } from "./product";

/* ---------------------------------------------------------------- pages */

export type StorePage = { id: number; handle: string; title: string; bodyHtml: string; templateSuffix: string | null; seo: { title: string | null; description: string | null } };

const loadPage = cached(
  async (handle: string): Promise<StorePage | null> => {
    const r = (await sql<{ id: string; handle: string; title: string; body_html: string; template_suffix: string | null; seo_title: string | null; seo_description: string | null }>(
      "SELECT id, handle, title, body_html, template_suffix, seo_title, seo_description FROM pages WHERE handle = $1 AND published",
      [handle],
    ))[0];
    return r
      ? { id: Number(r.id), handle: r.handle, title: r.title, bodyHtml: r.body_html, templateSuffix: r.template_suffix, seo: { title: r.seo_title, description: r.seo_description } }
      : null;
  },
  "page",
  [TAGS.pages],
);
export const getPage = cache((handle: string) => loadPage(handle));

/* ---------------------------------------------------------------- blogs */

export type StoreBlog = { id: number; handle: string; title: string; url: string; seo: { title: string | null; description: string | null } };

const loadBlog = cached(
  async (handle: string): Promise<StoreBlog | null> => {
    const r = (await sql<{ id: string; handle: string; title: string; seo_title: string | null; seo_description: string | null }>(
      "SELECT id, handle, title, seo_title, seo_description FROM blogs WHERE handle = $1",
      [handle],
    ))[0];
    return r ? { id: Number(r.id), handle: r.handle, title: r.title, url: `/blogs/${r.handle}`, seo: { title: r.seo_title, description: r.seo_description } } : null;
  },
  "blog",
  [TAGS.blogs],
);
export const getBlog = cache((handle: string) => loadBlog(handle));

/** Liquid `strip_html` */
export const stripHtml = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "").replace(/<[^>]*>/g, "");

/** sections/blog.liquid + article.liquid: `article.content | strip_html | split: ' ' | size | divided_by: 200`. */
/** (Ruby's `split(' ')` splits on runs of ASCII whitespace only, so a no-break space joins words.) */
export const readMinutes = (html: string) => Math.floor(stripHtml(html).split(/[ \t\n\v\f\r]+/).filter(Boolean).length / 200);

export type BlogListArticle = {
  url: string; title: string; publishedAt: string; tags: string[]; readMinutes: number; excerptOrContent: string;
  image: { url: string; alt: string; width: number | null; height: number | null } | null;
};

const PUBLISHED = "a.published_at IS NOT NULL AND a.published_at <= now()";

/** `paginate blog.articles by n` — newest first. */
export const getBlogArticles = cached(
  async (blogId: number, page: number, perPage: number): Promise<{ articles: BlogListArticle[]; total: number }> => {
    const [rows, count] = await Promise.all([
      sql<{ handle: string; title: string; published_at: Date; tags: string[]; body_html: string; excerpt_html: string; filename: string | null; image_alt: string; width: number | null; height: number | null; blog: string }>(
        `SELECT a.handle, a.title, a.published_at, a.tags, a.body_html, a.excerpt_html, a.image_alt, f.filename, f.width, f.height, b.handle AS blog
           FROM articles a JOIN blogs b ON b.id = a.blog_id LEFT JOIN files f ON f.id = a.image_file_id
          WHERE a.blog_id = $1 AND ${PUBLISHED} ORDER BY a.published_at DESC, a.id DESC OFFSET $2 LIMIT $3`,
        [blogId, (page - 1) * perPage, perPage],
      ),
      sql<{ n: number }>(`SELECT count(*)::int AS n FROM articles a WHERE a.blog_id = $1 AND ${PUBLISHED}`, [blogId]),
    ]);
    return {
      total: count[0]?.n ?? 0,
      articles: rows.map((a) => ({
        url: `/blogs/${a.blog}/${a.handle}`,
        title: a.title,
        publishedAt: new Date(a.published_at).toISOString(),
        tags: a.tags,
        readMinutes: readMinutes(a.body_html),
        excerptOrContent: a.excerpt_html || a.body_html,
        image: a.filename ? { url: mediaUrl(a.filename), alt: a.image_alt, width: a.width, height: a.height } : null,
      })),
    };
  },
  "blog-articles",
  [TAGS.blogs],
);

export type StoreArticle = {
  id: number; handle: string; url: string; title: string; author: string; bodyHtml: string; excerptHtml: string; tags: string[];
  publishedAt: string; updatedAt: string; readMinutes: number;
  image: { url: string; alt: string; width: number | null; height: number | null } | null;
  seo: { title: string | null; description: string | null };
  /** Shopify `blog.next_article` (older) / `blog.previous_article` (newer). */
  older: { url: string; title: string } | null;
  newer: { url: string; title: string } | null;
  relatedProductHandles: string[];
};

const loadArticle = cached(
  async (blogHandle: string, handle: string): Promise<StoreArticle | null> => {
    const a = (await sql<{
      id: string; blog_id: string; handle: string; title: string; author: string; body_html: string; excerpt_html: string; tags: string[];
      published_at: Date; updated_at: Date; image_alt: string; filename: string | null; width: number | null; height: number | null;
      seo_title: string | null; seo_description: string | null; blog: string;
    }>(
      `SELECT a.*, f.filename, f.width, f.height, b.handle AS blog FROM articles a JOIN blogs b ON b.id = a.blog_id
         LEFT JOIN files f ON f.id = a.image_file_id WHERE b.handle = $1 AND a.handle = $2 AND ${PUBLISHED}`,
      [blogHandle, handle],
    ))[0];
    if (!a) return null;
    const near = async (dir: "older" | "newer") =>
      (await sql<{ handle: string; title: string }>(
        `SELECT a.handle, a.title FROM articles a WHERE a.blog_id = $1 AND ${PUBLISHED} AND
           ${dir === "older" ? "(a.published_at, a.id) < ($2, $3) ORDER BY a.published_at DESC, a.id DESC" : "(a.published_at, a.id) > ($2, $3) ORDER BY a.published_at, a.id"} LIMIT 1`,
        [a.blog_id, a.published_at, a.id],
      ))[0];
    const [older, newer, mf] = await Promise.all([near("older"), near("newer"), resolveMetafields("article", [Number(a.id)], ["custom.blog_related_product"])]);
    const link = (r?: { handle: string; title: string }) => (r ? { url: `/blogs/${a.blog}/${r.handle}`, title: r.title } : null);
    return {
      id: Number(a.id), handle: a.handle, url: `/blogs/${a.blog}/${a.handle}`, title: a.title, author: a.author, bodyHtml: a.body_html,
      excerptHtml: a.excerpt_html, tags: a.tags, publishedAt: new Date(a.published_at).toISOString(), updatedAt: new Date(a.updated_at).toISOString(),
      readMinutes: readMinutes(a.body_html),
      image: a.filename ? { url: mediaUrl(a.filename), alt: a.image_alt, width: a.width, height: a.height } : null,
      seo: { title: a.seo_title, description: a.seo_description },
      older: link(older), newer: link(newer),
      relatedProductHandles: productRefHandles(mf.get(Number(a.id))?.["custom.blog_related_product"]),
    };
  },
  "article",
  [TAGS.blogs, TAGS.products],
);
export const getArticle = cache((blogHandle: string, handle: string) => loadArticle(blogHandle, handle));

/* ------------------------------------------------------------- sitemap */

/** Data for snippets/html-sitemap.liquid */
export const getSitemapData = cached(
  async () => {
    const [collections, articles, pages] = await Promise.all([
      sql<{ handle: string; title: string; n: number }>(
        `SELECT c.handle, c.title, (SELECT count(*)::int FROM collection_products cp WHERE cp.collection_id = c.id) AS n
           FROM collections c WHERE c.published ORDER BY c.title`,
      ),
      sql<{ handle: string; title: string; blog: string }>(
        `SELECT a.handle, a.title, b.handle AS blog FROM articles a JOIN blogs b ON b.id = a.blog_id WHERE ${PUBLISHED} ORDER BY a.published_at DESC, a.id DESC`,
      ),
      sql<{ handle: string; title: string }>("SELECT handle, title FROM pages WHERE published ORDER BY title"),
    ]);
    return { collections, articles, pages };
  },
  "sitemap-data",
  [TAGS.collections, TAGS.blogs, TAGS.pages],
);

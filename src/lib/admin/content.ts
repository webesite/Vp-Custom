import "server-only";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/data/media";
import { cleanHandle, getMetafields, gid, like, offsetOf, paged, type MetafieldValue, type PageInfo } from "./common";

/* ---------------------------------- menus --------------------------------- */

export type MenuItem = { title: string; url: string; items: MenuItem[] };
export type Menu = { handle: string; title: string; items: MenuItem[] };

export async function listMenus(): Promise<Menu[]> {
  return sql<Menu>("SELECT handle, title, items FROM menus ORDER BY title");
}

/** Text form: one link per line `Title | /url`; two leading spaces per nesting level. */
export function menuToText(items: MenuItem[], depth = 0): string {
  return items.map((i) => `${"  ".repeat(depth)}${i.title} | ${i.url}${i.items?.length ? "\n" + menuToText(i.items, depth + 1) : ""}`).join("\n");
}

export function textToMenu(text: string): MenuItem[] {
  const root: MenuItem[] = [];
  const stack: { depth: number; items: MenuItem[] }[] = [{ depth: -1, items: root }];
  for (const [n, raw] of text.replace(/\t/g, "  ").split(/\r?\n/).entries()) {
    if (!raw.trim()) continue;
    const depth = Math.min(2, Math.floor((raw.length - raw.trimStart().length) / 2));
    const cut = raw.lastIndexOf("|");
    if (cut < 0) throw new Error(`Line ${n + 1}: use "Title | /url"`);
    const title = raw.slice(0, cut).trim();
    const url = raw.slice(cut + 1).trim();
    if (!title || !url) throw new Error(`Line ${n + 1}: title and URL are required`);
    if (!/^(\/|https?:\/\/|#|mailto:|tel:)/i.test(url) || url.startsWith("//")) throw new Error(`Line ${n + 1}: URL must start with /, https://, mailto: or tel:`);
    while (stack[stack.length - 1].depth >= depth) stack.pop();
    const item: MenuItem = { title, url, items: [] };
    stack[stack.length - 1].items.push(item);
    stack.push({ depth, items: item.items });
  }
  return root;
}

export async function saveMenu(handle: string, title: string, items: MenuItem[], isNew: boolean): Promise<string> {
  const h = cleanHandle(handle, title);
  if (isNew && (await sql("SELECT 1 FROM menus WHERE handle = $1", [h])).length) throw new Error(`Menu "${h}" already exists.`);
  await sql(
    "INSERT INTO menus (handle, title, items) VALUES ($1, $2, $3) ON CONFLICT (handle) DO UPDATE SET title = EXCLUDED.title, items = EXCLUDED.items",
    [h, title || h, JSON.stringify(items)],
  );
  return h;
}

export async function deleteMenu(handle: string): Promise<void> {
  await sql("DELETE FROM menus WHERE handle = $1", [handle]);
}

/* -------------------------------- articles -------------------------------- */

export type ArticleRow = { id: string; legacyId: string; blog: string; handle: string; title: string; author: string; publishedAt: string | null; updatedAt: string; image: string | null };
export type ArticleDetail = ArticleRow & {
  blogId: string; bodyHtml: string; excerptHtml: string; tags: string[]; imageAlt: string; imageFileId: string | null;
  seo: { title: string | null; description: string | null }; metafields: MetafieldValue[];
};

type RawA = { id: string; blog: string; handle: string; title: string; author: string; published_at: Date | null; updated_at: Date; filename: string | null };
const A_ROW = `SELECT a.id, b.handle AS blog, a.handle, a.title, a.author, a.published_at, a.updated_at, f.filename
  FROM articles a JOIN blogs b ON b.id = a.blog_id LEFT JOIN files f ON f.id = a.image_file_id`;
const toA = (a: RawA): ArticleRow => ({
  id: gid("Article", a.id), legacyId: String(a.id), blog: a.blog, handle: a.handle, title: a.title, author: a.author,
  publishedAt: a.published_at ? a.published_at.toISOString() : null, updatedAt: a.updated_at.toISOString(), image: a.filename ? mediaUrl(a.filename) : null,
});

export async function listBlogs(): Promise<{ id: string; handle: string; title: string; seoTitle: string | null; seoDescription: string | null }[]> {
  return sql("SELECT id::text, handle, title, seo_title AS \"seoTitle\", seo_description AS \"seoDescription\" FROM blogs ORDER BY id");
}

export async function listArticles(opts: { query?: string; after?: string | null; before?: string | null } = {}): Promise<{ rows: ArticleRow[]; pageInfo: PageInfo }> {
  const offset = offsetOf(opts);
  const rows = opts.query
    ? await sql<RawA>(`${A_ROW} WHERE a.title ILIKE $1 OR a.handle ILIKE $1 ORDER BY a.published_at DESC NULLS FIRST, a.id DESC OFFSET $2 LIMIT 51`, [like(opts.query), offset])
    : await sql<RawA>(`${A_ROW} ORDER BY a.published_at DESC NULLS FIRST, a.id DESC OFFSET $1 LIMIT 51`, [offset]);
  return paged(rows.map(toA), offset, 50);
}

export async function getArticle(legacyId: string): Promise<ArticleDetail | null> {
  const a = (await sql<RawA & { blog_id: string; body_html: string; excerpt_html: string; tags: string[]; image_alt: string; image_file_id: string | null; seo_title: string | null; seo_description: string | null }>(
    `${A_ROW.replace("FROM articles a", ", a.blog_id, a.body_html, a.excerpt_html, a.tags, a.image_alt, a.image_file_id, a.seo_title, a.seo_description FROM articles a")} WHERE a.id = $1`,
    [Number(legacyId)],
  ))[0];
  if (!a) return null;
  return {
    ...toA(a), blogId: String(a.blog_id), bodyHtml: a.body_html, excerptHtml: a.excerpt_html, tags: a.tags, imageAlt: a.image_alt, imageFileId: a.image_file_id,
    seo: { title: a.seo_title, description: a.seo_description }, metafields: await getMetafields("article", Number(a.id)),
  };
}

export type ArticleUpdate = {
  id: number; blogId: number; title: string; handle: string; author: string; bodyHtml: string; excerptHtml: string; tags: string[];
  imageAlt: string; seoTitle: string; seoDescription: string; publishedAt: string | null;
};

export async function saveArticle(u: ArticleUpdate): Promise<{ legacyId: string; blog: string; handle: string }> {
  if (!u.title) throw new Error("Title is required.");
  const handle = cleanHandle(u.handle, u.title);
  if ((await sql("SELECT 1 FROM articles WHERE blog_id = $1 AND handle = $2 AND id <> $3", [u.blogId, handle, u.id])).length) throw new Error(`Handle "${handle}" is already used in this blog.`);
  const pub = u.publishedAt ? new Date(u.publishedAt) : null;
  if (pub && Number.isNaN(pub.getTime())) throw new Error("Invalid publish date.");
  const params = [u.blogId, handle, u.title, u.author, u.bodyHtml, u.excerptHtml, u.tags, u.imageAlt, u.seoTitle || null, u.seoDescription || null, pub];
  const r = u.id
    ? await sql<{ id: string }>(
        `UPDATE articles SET blog_id = $1, handle = $2, title = $3, author = $4, body_html = $5, excerpt_html = $6, tags = $7, image_alt = $8,
                seo_title = $9, seo_description = $10, published_at = $11, updated_at = now() WHERE id = $12 RETURNING id`,
        [...params, u.id],
      )
    : await sql<{ id: string }>(
        `INSERT INTO articles (blog_id, handle, title, author, body_html, excerpt_html, tags, image_alt, seo_title, seo_description, published_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
        params,
      );
  if (!r[0]) throw new Error("Article not found.");
  const blog = (await sql<{ handle: string }>("SELECT handle FROM blogs WHERE id = $1", [u.blogId]))[0]?.handle ?? "";
  return { legacyId: String(r[0].id), blog, handle };
}

export async function setArticleImage(id: number, fileId: number | null): Promise<void> {
  await sql("UPDATE articles SET image_file_id = $2, updated_at = now() WHERE id = $1", [id, fileId]);
}

export async function deleteArticle(id: number): Promise<void> {
  await sql("DELETE FROM metafields WHERE owner_type = 'article' AND owner_id = $1", [id]);
  await sql("DELETE FROM articles WHERE id = $1", [id]);
}

export async function updateBlog(id: number, title: string, seoTitle: string, seoDescription: string): Promise<void> {
  await sql("UPDATE blogs SET title = $2, seo_title = $3, seo_description = $4 WHERE id = $1", [id, title, seoTitle || null, seoDescription || null]);
}

/* ---------------------------------- pages --------------------------------- */

export type PageRow = { id: string; legacyId: string; handle: string; title: string; templateSuffix: string | null; published: boolean; updatedAt: string };
export type PageDetail = PageRow & { bodyHtml: string; seo: { title: string | null; description: string | null } };

export async function listPages(): Promise<PageRow[]> {
  const rows = await sql<{ id: string; handle: string; title: string; template_suffix: string | null; published: boolean; updated_at: Date }>(
    "SELECT id, handle, title, template_suffix, published, updated_at FROM pages ORDER BY title",
  );
  return rows.map((p) => ({ id: gid("Page", p.id), legacyId: String(p.id), handle: p.handle, title: p.title, templateSuffix: p.template_suffix, published: p.published, updatedAt: p.updated_at.toISOString() }));
}

export async function getPage(legacyId: string): Promise<PageDetail | null> {
  const p = (await sql<{ id: string; handle: string; title: string; body_html: string; template_suffix: string | null; published: boolean; updated_at: Date; seo_title: string | null; seo_description: string | null }>(
    "SELECT * FROM pages WHERE id = $1",
    [Number(legacyId)],
  ))[0];
  if (!p) return null;
  return {
    id: gid("Page", p.id), legacyId: String(p.id), handle: p.handle, title: p.title, templateSuffix: p.template_suffix, published: p.published, updatedAt: p.updated_at.toISOString(),
    bodyHtml: p.body_html, seo: { title: p.seo_title, description: p.seo_description },
  };
}

export async function savePage(u: { id: number; title: string; handle: string; bodyHtml: string; templateSuffix: string | null; published: boolean; seoTitle: string; seoDescription: string }): Promise<{ legacyId: string; handle: string }> {
  if (!u.title) throw new Error("Title is required.");
  const handle = cleanHandle(u.handle, u.title);
  if ((await sql("SELECT 1 FROM pages WHERE handle = $1 AND id <> $2", [handle, u.id])).length) throw new Error(`Handle "${handle}" is already used.`);
  const params = [handle, u.title, u.bodyHtml, u.templateSuffix || null, u.published, u.seoTitle || null, u.seoDescription || null];
  const r = u.id
    ? await sql<{ id: string }>(
        "UPDATE pages SET handle = $1, title = $2, body_html = $3, template_suffix = $4, published = $5, seo_title = $6, seo_description = $7, updated_at = now() WHERE id = $8 RETURNING id",
        [...params, u.id],
      )
    : await sql<{ id: string }>("INSERT INTO pages (handle, title, body_html, template_suffix, published, seo_title, seo_description) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id", params);
  if (!r[0]) throw new Error("Page not found.");
  return { legacyId: String(r[0].id), handle };
}

export async function deletePage(id: number): Promise<void> {
  await sql("DELETE FROM metafields WHERE owner_type = 'page' AND owner_id = $1", [id]);
  await sql("DELETE FROM pages WHERE id = $1", [id]);
}

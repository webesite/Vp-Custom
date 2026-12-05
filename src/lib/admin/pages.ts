import "server-only";
import { sql } from "@/lib/db";
import { cleanHandle } from "./common";

/* ---------------------------------- pages --------------------------------- */

export type AdminPage = {
  id: string;
  handle: string;
  title: string;
  bodyHtml: string;
  templateSuffix: string;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  updatedAt: string;
};

type Row = { id: string; handle: string; title: string; body_html: string; template_suffix: string | null; seo_title: string | null; seo_description: string | null; published: boolean; updated_at: Date };
const toPage = (r: Row): AdminPage => ({
  id: String(r.id),
  handle: r.handle,
  title: r.title,
  bodyHtml: r.body_html,
  templateSuffix: r.template_suffix ?? "",
  seoTitle: r.seo_title ?? "",
  seoDescription: r.seo_description ?? "",
  published: r.published,
  updatedAt: new Date(r.updated_at).toISOString(),
});

export async function listPages(): Promise<AdminPage[]> {
  return (await sql<Row>("SELECT * FROM pages ORDER BY title")).map(toPage);
}

export async function getPageById(id: number): Promise<AdminPage | null> {
  const r = await sql<Row>("SELECT * FROM pages WHERE id = $1", [id]);
  return r[0] ? toPage(r[0]) : null;
}

export type PageUpdate = { id: number; title: string; handle: string; bodyHtml: string; templateSuffix: string; seoTitle: string; seoDescription: string; published: boolean };

export async function savePage(u: PageUpdate): Promise<{ id: string; handle: string }> {
  if (!u.title) throw new Error("Title is required.");
  const handle = cleanHandle(u.handle, u.title);
  if ((await sql("SELECT 1 FROM pages WHERE handle = $1 AND id <> $2", [handle, u.id])).length) throw new Error(`Handle "${handle}" is already used by another page.`);
  const params = [handle, u.title, u.bodyHtml, u.templateSuffix || null, u.seoTitle || null, u.seoDescription || null, u.published];
  const r = u.id
    ? await sql<{ id: string }>(
        `UPDATE pages SET handle = $1, title = $2, body_html = $3, template_suffix = $4, seo_title = $5, seo_description = $6, published = $7, updated_at = now()
          WHERE id = $8 RETURNING id`,
        [...params, u.id],
      )
    : await sql<{ id: string }>(
        `INSERT INTO pages (handle, title, body_html, template_suffix, seo_title, seo_description, published) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        params,
      );
  if (!r[0]) throw new Error("Page not found.");
  return { id: String(r[0].id), handle };
}

export async function deletePage(id: number): Promise<void> {
  await sql("DELETE FROM metafields WHERE owner_type = 'page' AND owner_id = $1", [id]);
  await sql("DELETE FROM pages WHERE id = $1", [id]);
}

/* -------------------------- contact form messages ------------------------- */

export type ContactMessage = { id: string; email: string; body: string; fields: Record<string, string>; page: string; readAt: string | null; createdAt: string };

export async function listMessages(limit = 200): Promise<ContactMessage[]> {
  const rows = await sql<{ id: string; email: string; body: string; fields: Record<string, string>; page: string; read_at: Date | null; created_at: Date }>(
    "SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT $1",
    [limit],
  );
  return rows.map((r) => ({
    id: String(r.id),
    email: r.email,
    body: r.body,
    fields: r.fields ?? {},
    page: r.page,
    readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function setMessageRead(id: number, read: boolean): Promise<void> {
  await sql("UPDATE contact_messages SET read_at = CASE WHEN $2 THEN now() ELSE NULL END WHERE id = $1", [id, read]);
}

export async function deleteMessage(id: number): Promise<void> {
  await sql("DELETE FROM contact_messages WHERE id = $1", [id]);
}

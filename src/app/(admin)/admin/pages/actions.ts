"use server";

import { revalidatePath } from "next/cache";
import { sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { audit, cleanHandle, uniqueHandle } from "@/lib/admin/common";
import { deletePage } from "@/lib/admin/pages";
import { purge } from "@/lib/admin/purge";

type Template = "text" | "banner" | "faq";

export async function savePageAction(input: {
  id: string;
  title: string;
  body: string;
  template: Template;
  published: boolean;
  seo: { title: string; description: string };
  banner: { image: string; heading: string; text: string; buttonText: string; buttonLink: string };
  faqs: { q: string; a: string }[];
}): Promise<{ ok: true; message?: string } | { ok: false; error: string }> {
  try {
    await requirePerm("website");
    const id = Number(input.id);
    if (!id) return { ok: false, error: "Invalid page id." };
    const title = (input.title || "").trim();
    if (!title) return { ok: false, error: "Title is required." };

    const existing = (await sql<{ handle: string; template_suffix: string | null }>("SELECT handle, template_suffix FROM pages WHERE id = $1", [id]))[0];
    if (!existing) return { ok: false, error: "Page not found." };

    const tpl: Template = input.template === "banner" || input.template === "faq" ? input.template : "text";
    const nextSuffix =
      tpl === "banner" || tpl === "faq"
        ? tpl
        : existing.template_suffix === "banner" || existing.template_suffix === "faq"
          ? null
          : existing.template_suffix;

    await tx(async (c) => {
      await c.query(
        `UPDATE pages
            SET title = $2,
                body_html = $3,
                template_suffix = $4,
                published = $5,
                seo_title = $6,
                seo_description = $7,
                updated_at = now()
          WHERE id = $1`,
        [
          id,
          title,
          input.body || "",
          nextSuffix,
          Boolean(input.published),
          (input.seo?.title || "").trim() || null,
          (input.seo?.description || "").trim() || null,
        ],
      );

      const metas: [string, string, string][] = [
        ["template", "single_line_text_field", tpl],
        ["banner", "json", JSON.stringify(input.banner || {})],
        ["faqs", "json", JSON.stringify(Array.isArray(input.faqs) ? input.faqs : [])],
      ];
      for (const [key, type, value] of metas) {
        await c.query(
          `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value, updated_at)
           VALUES ('page', $1, 'vm', $2, $3, $4, now())
           ON CONFLICT (owner_type, owner_id, namespace, key)
           DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`,
          [id, key, type, value],
        );
      }
    });

    await audit("page.update", "page", String(id), { handle: existing.handle });
    purge({ kind: "page" });
    revalidatePath("/admin/pages");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save page." };
  }
}

export async function createPageAction(input: {
  title: string;
  handle: string;
  template: Template;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requirePerm("website");
    const title = (input.title || "").trim();
    if (!title) return { ok: false, error: "Title is required." };
    const handle = await uniqueHandle("pages", cleanHandle(input.handle || "", title));
    const tpl: Template = input.template === "banner" || input.template === "faq" ? input.template : "text";
    const suffix = tpl === "text" ? null : tpl;

    const r = await sql<{ id: string }>(
      `INSERT INTO pages (handle, title, body_html, template_suffix, published)
       VALUES ($1, $2, '', $3, false)
       RETURNING id::text`,
      [handle, title, suffix],
    );
    const id = Number(r[0].id);
    await sql(
      `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value, updated_at)
       VALUES ('page', $1, 'vm', 'template', 'single_line_text_field', $2, now())
       ON CONFLICT (owner_type, owner_id, namespace, key)
       DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [id, tpl],
    );

    await audit("page.create", "page", String(id), { handle });
    purge({ kind: "page" });
    revalidatePath("/admin/pages");
    return { ok: true, id: String(id) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not create the page." };
  }
}

export async function deletePageAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requirePerm("website");
    await deletePage(Number(id));
    await audit("page.delete", "page", id);
    purge({ kind: "page" });
    revalidatePath("/admin/pages");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete page." };
  }
}

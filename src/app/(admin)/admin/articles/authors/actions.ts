"use server";

import { revalidatePath } from "next/cache";
import { tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";
import { cleanAuthors, type BlogAuthor } from "./lib";

export async function saveAuthorsAction(list: BlogAuthor[]): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("website");
    const value = cleanAuthors(list);
    await tx(async (c) => {
      await c.query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('blog_authors', $1::jsonb, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        [JSON.stringify(value)],
      );
      await c.query(
        "INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, 'blog.authors', 'settings', 'blog_authors', $2::jsonb)",
        [me.name, JSON.stringify({ count: value.length })],
      );
    });
    purge({ kind: "blog" });
    revalidatePath("/admin/articles/authors");
    revalidatePath("/blogs", "layout");
    return { ok: true, message: "Authors saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { audit, deleteMetafields, setMetafields, type MetafieldInput } from "@/lib/admin/common";
import { deleteArticle, saveArticle, setArticleImage } from "@/lib/admin/content";
import { purge } from "@/lib/admin/purge";

export interface SavePostInput {
  id?: string;
  blogId: number;
  title: string;
  handle: string;
  body: string;
  summary: string;
  tags: string;
  author: string;
  isPublished: boolean;
  publishDate?: string;
  imageUrl?: string;
  category: string;
  quickAnswer: string;
  productSlugs: string[];
  authorId: string;
  seoTitle: string;
  seoDescription: string;
}

export async function savePostAction(input: SavePostInput): Promise<{ ok: boolean; id?: string; message?: string; error?: string }> {
  try {
    await requirePerm("website");
    const numId = input.id ? Number(input.id) : 0;
    const tags = [...new Set(input.tags.split(",").map((t) => t.trim()).filter(Boolean))];
    const publishedAt = input.isPublished
      ? input.publishDate || new Date().toISOString()
      : null;

    const saved = await saveArticle({
      id: numId,
      blogId: input.blogId,
      title: input.title.trim(),
      handle: input.handle.trim(),
      author: input.author.trim(),
      bodyHtml: input.body,
      excerptHtml: input.summary,
      tags,
      imageAlt: "",
      seoTitle: input.seoTitle.trim(),
      seoDescription: input.seoDescription.trim(),
      publishedAt,
    });

    const articleId = Number(saved.legacyId);

    if (input.imageUrl !== undefined) {
      const trimmed = input.imageUrl.trim();
      if (!trimmed) {
        await setArticleImage(articleId, null);
      } else if (trimmed.startsWith("/media/")) {
        const filename = trimmed.slice("/media/".length).split("?")[0];
        const row = (await sql<{ id: string }>("SELECT id::text FROM files WHERE filename = $1 LIMIT 1", [filename]))[0];
        if (row) await setArticleImage(articleId, Number(row.id));
      }
    }

    const toSet: MetafieldInput[] = [];
    const toDel: { ownerType: "article"; ownerId: number; namespace: string; key: string }[] = [];
    const metaPairs: [string, string, string][] = [
      ["category", "single_line_text_field", input.category.trim()],
      ["quick_answer", "multi_line_text_field", input.quickAnswer.trim()],
      ["product_slugs", "json", input.productSlugs.length ? JSON.stringify(input.productSlugs) : ""],
      ["author_id", "single_line_text_field", input.authorId.trim()],
    ];
    for (const [key, type, val] of metaPairs) {
      if (val) toSet.push({ ownerType: "article", ownerId: articleId, namespace: "vm", key, type, value: val });
      else toDel.push({ ownerType: "article", ownerId: articleId, namespace: "vm", key });
    }
    if (toSet.length) await setMetafields(toSet);
    if (toDel.length) await deleteMetafields(toDel);

    await audit(numId ? "article.update" : "article.create", "article", saved.legacyId, { handle: saved.handle });
    purge({ kind: "blog" });
    revalidatePath("/admin/articles");
    revalidatePath(`/admin/articles/${saved.legacyId}`);
    revalidatePath("/blogs", "layout");

    return { ok: true, id: saved.legacyId, message: "Saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save." };
  }
}

export async function deletePostAction(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await requirePerm("website");
    await deleteArticle(Number(id));
    await audit("article.delete", "article", id);
    purge({ kind: "blog" });
    revalidatePath("/admin/articles");
    revalidatePath("/blogs", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete." };
  }
}

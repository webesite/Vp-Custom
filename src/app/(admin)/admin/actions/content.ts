"use server";
import { runAdminAction, safeBack, fstr, fbool, tagsFrom } from "@/lib/admin/action";
import { applyMetafieldChanges, audit } from "@/lib/admin/common";
import { changedFields } from "@/lib/admin/formFields";
import { deleteFile, formFile, saveUpload, updateFileAlt } from "@/lib/admin/files";
import { deleteArticle, deleteMenu, saveArticle, saveMenu, setArticleImage, textToMenu, updateBlog } from "@/lib/admin/content";
import { purge } from "@/lib/admin/purge";

/* ---------------------------------- files --------------------------------- */

export async function uploadFilesAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/files", async () => {
    const files = fd.getAll("files").filter((f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f && (f as File).size > 0);
    if (!files.length) throw new Error("Choose at least one image.");
    for (const f of files) await saveUpload(f, "");
    await audit("files.upload", "file", "-", { count: files.length });
    return `${files.length} file(s) uploaded.`;
  });
}

export async function saveFileAltAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/files"), async () => {
    await updateFileAlt(fstr(fd, "id"), fstr(fd, "alt").trim());
    purge({ kind: "all" });
    return "Alt text saved.";
  });
}

export async function deleteFileAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/files"), async () => {
    await deleteFile(fstr(fd, "id"));
    await audit("file.delete", "file", fstr(fd, "id"));
    return "File deleted.";
  });
}

/* ---------------------------------- menus --------------------------------- */

export async function saveMenuAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/menus", async () => {
    const items = textToMenu(fstr(fd, "items"));
    const handle = await saveMenu(fstr(fd, "handle").trim(), fstr(fd, "title").trim(), items, fbool(fd, "isNew"));
    await audit("menu.save", "menu", handle);
    purge({ kind: "menu" });
    return `Menu "${handle}" saved.`;
  });
}

export async function deleteMenuAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/menus", async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deleteMenu(fstr(fd, "handle"));
    purge({ kind: "menu" });
    return "Menu deleted.";
  });
}

/* -------------------------------- articles -------------------------------- */

export async function saveArticleAction(fd: FormData): Promise<void> {
  const id = Number(fstr(fd, "id")) || 0;
  await runAdminAction(safeBack(fd.get("back"), "/admin/articles"), async () => {
    const pubMode = fstr(fd, "visibility");
    const date = fstr(fd, "publishedAt").trim();
    const a = await saveArticle({
      id,
      blogId: Number(fstr(fd, "blogId")),
      title: fstr(fd, "title").trim(),
      handle: fstr(fd, "handle").trim(),
      author: fstr(fd, "author").trim(),
      bodyHtml: fstr(fd, "bodyHtml"),
      excerptHtml: fstr(fd, "excerptHtml"),
      tags: tagsFrom(fstr(fd, "tags")),
      imageAlt: fstr(fd, "imageAlt").trim(),
      seoTitle: fstr(fd, "seoTitle").trim(),
      seoDescription: fstr(fd, "seoDescription").trim(),
      publishedAt: pubMode === "hidden" ? null : date ? new Date(/[zZ]|[+-]\d\d:\d\d$/.test(date) ? date : `${date}+04:00`).toISOString() : new Date().toISOString(),
    });
    const file = formFile(fd, "image");
    if (file) await setArticleImage(Number(a.legacyId), await saveUpload(file, fstr(fd, "imageAlt").trim()));
    else if (fbool(fd, "removeImage")) await setArticleImage(Number(a.legacyId), null);
    await applyMetafieldChanges("article", Number(a.legacyId), changedFields(fd));
    await audit(id ? "article.update" : "article.create", "article", a.legacyId, { handle: a.handle });
    purge({ kind: "blog" });
    return { message: "Article saved.", to: `/admin/articles/${a.legacyId}` };
  });
}

export async function deleteArticleAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/articles"), async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deleteArticle(Number(fstr(fd, "id")));
    await audit("article.delete", "article", fstr(fd, "id"));
    purge({ kind: "blog" });
    return { message: "Article deleted.", to: "/admin/articles" };
  });
}

export async function saveBlogAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/articles", async () => {
    const title = fstr(fd, "title").trim();
    if (!title) throw new Error("Blog title is required.");
    await updateBlog(Number(fstr(fd, "id")), title, fstr(fd, "seoTitle").trim(), fstr(fd, "seoDescription").trim());
    purge({ kind: "blog" });
    return "Blog saved.";
  });
}

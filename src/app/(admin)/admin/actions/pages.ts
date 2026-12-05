"use server";
import { runAdminAction, safeBack, fstr, fbool } from "@/lib/admin/action";
import { audit } from "@/lib/admin/common";
import { savePage, deletePage, setMessageRead, deleteMessage } from "@/lib/admin/pages";
import { purge } from "@/lib/admin/purge";

/* ---------------------------------- pages --------------------------------- */

export async function savePageAction(fd: FormData): Promise<void> {
  const id = Number(fstr(fd, "id")) || 0;
  await runAdminAction(safeBack(fd.get("back"), "/admin/pages"), async () => {
    const p = await savePage({
      id,
      title: fstr(fd, "title").trim(),
      handle: fstr(fd, "handle").trim(),
      bodyHtml: fstr(fd, "bodyHtml"),
      templateSuffix: fstr(fd, "templateSuffix").trim(),
      seoTitle: fstr(fd, "seoTitle").trim(),
      seoDescription: fstr(fd, "seoDescription").trim(),
      published: fstr(fd, "visibility") !== "hidden",
    });
    await audit(id ? "page.update" : "page.create", "page", p.id, { handle: p.handle });
    purge({ kind: "page" });
    return { message: "Page saved.", to: `/admin/pages/${p.id}` };
  });
}

export async function deletePageAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/pages"), async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deletePage(Number(fstr(fd, "id")));
    await audit("page.delete", "page", fstr(fd, "id"));
    purge({ kind: "page" });
    return { message: "Page deleted.", to: "/admin/pages" };
  });
}

/* -------------------------------- messages -------------------------------- */

export async function markMessageAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/messages", async () => {
    await setMessageRead(Number(fstr(fd, "id")), fbool(fd, "read"));
  });
}

export async function deleteMessageAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/messages", async () => {
    await deleteMessage(Number(fstr(fd, "id")));
    await audit("message.delete", "contact_message", fstr(fd, "id"));
    return { message: "Message deleted." };
  });
}

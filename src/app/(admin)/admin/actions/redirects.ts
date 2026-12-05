"use server";
import { runAdminAction, safeBack, fstr } from "@/lib/admin/action";
import { createRedirect, updateRedirect, deleteRedirect } from "@/lib/admin/redirects";
import { purge } from "@/lib/admin/purge";

const back = (fd: FormData) => safeBack(fd.get("back"), "/admin/redirects");

export async function createRedirectAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    await createRedirect(fstr(fd, "path"), fstr(fd, "target"));
    purge({ kind: "redirect" });
    return "Redirect created.";
  });
}

export async function updateRedirectAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    await updateRedirect(fstr(fd, "id"), fstr(fd, "path"), fstr(fd, "target"));
    purge({ kind: "redirect" });
    return "Redirect updated.";
  });
}

export async function deleteRedirectAction(fd: FormData): Promise<void> {
  await runAdminAction(back(fd), async () => {
    await deleteRedirect(fstr(fd, "id"));
    purge({ kind: "redirect" });
    return "Redirect deleted.";
  });
}

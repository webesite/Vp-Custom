"use server";
import { runAdminAction, safeBack, fstr } from "@/lib/admin/action";
import { updateMetaobject, createMetaobject, deleteMetaobject, metaobjectDefinitionByType } from "@/lib/admin/metaobjects";
import { changedFields } from "@/lib/admin/formFields";
import { legacyId, audit } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";

export async function saveMetaobjectAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/metaobjects"), async () => {
    const fields = changedFields(fd).map((c) => ({ key: c.key, value: c.value }));
    const handle = fstr(fd, "handle").trim();
    if (!fields.length && handle === fstr(fd, "oldHandle")) return "Nothing changed.";
    await updateMetaobject(fstr(fd, "id"), handle, fields);
    await audit("metaobject.update", "metaobject", legacyId(fstr(fd, "id")));
    purge({ kind: "metaobject" });
    return `Saved · ${fields.length} field(s).`;
  });
}

export async function createMetaobjectAction(fd: FormData): Promise<void> {
  const type = fstr(fd, "type");
  await runAdminAction(safeBack(fd.get("back"), `/admin/metaobjects/${type}`), async () => {
    const def = await metaobjectDefinitionByType(type);
    if (!def) throw new Error("Unknown metaobject type");
    const fields = changedFields(fd)
      .filter((c) => c.value !== null)
      .map((c) => ({ key: c.key, value: c.value! }));
    const missing = def.fields.filter((f) => f.required && !fields.some((x) => x.key === f.key));
    if (missing.length) throw new Error(`Required: ${missing.map((f) => f.name).join(", ")}`);
    const id = await createMetaobject(type, fields, { handle: fstr(fd, "handle").trim() || undefined });
    purge({ kind: "metaobject" });
    return { message: "Entry created.", to: `/admin/metaobjects/${type}/${legacyId(id)}` };
  });
}

export async function deleteMetaobjectAction(fd: FormData): Promise<void> {
  const type = fstr(fd, "type");
  await runAdminAction(safeBack(fd.get("back"), `/admin/metaobjects/${type}`), async () => {
    if (fstr(fd, "confirm") !== "DELETE") throw new Error("Type DELETE to confirm.");
    await deleteMetaobject(fstr(fd, "id"));
    await audit("metaobject.delete", "metaobject", legacyId(fstr(fd, "id")), { type });
    purge({ kind: "metaobject" });
    return { message: "Entry deleted.", to: `/admin/metaobjects/${type}` };
  });
}

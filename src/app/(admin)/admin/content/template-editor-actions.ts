"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";
import { parseThemeJson, readThemeFileFresh, writeThemeFiles } from "@/lib/theme/store";
import type { Settings, TemplateJson } from "@/lib/theme/types";

export async function saveTemplateSectionDataAction(input: {
  filename: string;
  sectionId: string;
  disabled: boolean;
  settings: Record<string, unknown>;
  blocks: { id: string; settings: Record<string, unknown> }[];
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    await requirePerm("website");
    if (!input.filename.startsWith("templates/") || !input.filename.endsWith(".json")) {
      return { ok: false, error: "Invalid template file." };
    }
    const raw = await readThemeFileFresh(input.filename);
    if (!raw) return { ok: false, error: `${input.filename} not found.` };
    const json = parseThemeJson<TemplateJson>(raw);
    const sec = json.sections?.[input.sectionId];
    if (!sec) return { ok: false, error: "Section not found." };

    sec.disabled = Boolean(input.disabled);
    sec.settings = { ...(sec.settings ?? {}), ...(input.settings as Settings) };
    if (sec.blocks && Array.isArray(input.blocks)) {
      for (const b of input.blocks) {
        if (sec.blocks[b.id]) {
          sec.blocks[b.id].settings = { ...(sec.blocks[b.id].settings ?? {}), ...(b.settings as Settings) };
        }
      }
    }

    await writeThemeFiles([{ filename: input.filename, content: JSON.stringify(json, null, 2) }]);
    purge({ kind: "all" });
    revalidatePath("/admin/content/sections");
    revalidatePath("/admin/pages");
    revalidatePath("/");
    revalidatePath("/pages/buy-juul-wholesale-in-uae");
    return { ok: true, message: "Section saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save section." };
  }
}

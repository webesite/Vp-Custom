"use server";
import { runAdminAction, safeBack, fstr } from "@/lib/admin/action";
import { readThemeFileFresh, writeThemeFiles, parseThemeJson } from "@/lib/theme/store";
import type { TemplateJson, Settings, SettingValue } from "@/lib/theme/types";
import { isThemeFile } from "@/lib/admin/themeFiles";
import { purge } from "@/lib/admin/purge";

function coerce(type: string, all: string[]): SettingValue {
  const raw = all[all.length - 1] ?? "";
  switch (type) {
    case "checkbox":
      return raw === "true";
    case "number":
    case "range": {
      if (raw.trim() === "") return null;
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(`"${raw}" is not a number`);
      return n;
    }
    case "product_list":
    case "collection_list":
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    default:
      return raw;
  }
}

/**
 * Saves one section of a theme JSON file (templates/*.json or a section group):
 * changed settings, changed block settings and the enabled / disabled flags.
 * Saved to the theme_files table; the storefront cache is purged.
 */
export async function saveThemeSectionAction(fd: FormData): Promise<void> {
  const file = fstr(fd, "file");
  await runAdminAction(safeBack(fd.get("back"), "/admin/theme"), async () => {
    if (!isThemeFile(file)) throw new Error("Invalid file");
    const sectionId = fstr(fd, "section");
    const raw = await readThemeFileFresh(file);
    if (!raw) throw new Error(`${file} not found in the theme`);
    const json = parseThemeJson<TemplateJson>(raw);
    const section = json.sections[sectionId];
    if (!section) throw new Error("Section no longer exists — reload the page.");

    let changes = 0;
    for (const [name, type] of fd.entries()) {
      if (!name.startsWith("tt|") || typeof type !== "string") continue;
      const path = name.slice(3); // settingId | blockId|settingId
      const all = fd.getAll(`tv|${path}`).map(String);
      const rawVal = all[all.length - 1] ?? "";
      if (rawVal.replace(/\r\n/g, "\n") === fstr(fd, `to|${path}`).replace(/\r\n/g, "\n")) continue;
      const parts = path.split("|");
      let target: Settings;
      if (parts.length === 2) {
        const block = section.blocks?.[parts[0]];
        if (!block) continue;
        target = block.settings ??= {};
      } else {
        target = section.settings ??= {};
      }
      const key = parts[parts.length - 1];
      try {
        target[key] = coerce(type, all);
      } catch (e) {
        throw new Error(`${key}: ${(e as Error).message}`);
      }
      changes++;
    }

    const enabled = (n: string) => {
      const v = fd.getAll(n).map(String);
      return v.length ? v[v.length - 1] === "1" : null;
    };
    const sEn = enabled("en|");
    if (sEn !== null && sEn === Boolean(section.disabled)) {
      if (sEn) delete section.disabled;
      else section.disabled = true;
      changes++;
    }
    for (const [bid, block] of Object.entries(section.blocks ?? {})) {
      const bEn = enabled(`en|${bid}`);
      if (bEn !== null && bEn === Boolean(block.disabled)) {
        if (bEn) delete block.disabled;
        else block.disabled = true;
        changes++;
      }
    }

    if (!changes) return "Nothing changed.";
    await writeThemeFiles([{ filename: file, content: JSON.stringify(json, null, 2) }]);
    purge({ kind: "theme" });
    return `Saved ${changes} change(s) to ${file}.`;
  });
}

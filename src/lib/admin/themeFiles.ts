import { promises as fs } from "fs";
import path from "path";

/** Theme JSON files editable from the panel. */
export const isThemeFile = (f: string) => /^(templates\/[a-z0-9_.-]+\.json|sections\/(header|footer)-group\.json)$/i.test(f) && !f.includes("..");

/** Template list (from the snapshot; the live theme has the same set). */
export async function listThemeFiles(): Promise<string[]> {
  const dir = path.join(process.cwd(), "theme-snapshot", "templates");
  const names = (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith(".json")).sort();
  return ["sections/header-group.json", "sections/footer-group.json", ...names.map((n) => `templates/${n}`)];
}

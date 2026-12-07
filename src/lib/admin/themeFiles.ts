import { sql } from "@/lib/db";

/** Theme JSON files editable from the panel. */
export const isThemeFile = (f: string) => /^(templates\/[a-z0-9_.-]+\.json|sections\/(header|footer)-group\.json)$/i.test(f) && !f.includes("..");

/** Template list (from the database, the only source of page content). */
export async function listThemeFiles(): Promise<string[]> {
  const rows = await sql<{ filename: string }>("SELECT filename FROM theme_files WHERE filename LIKE 'templates/%.json' ORDER BY filename").catch(() => []);
  return ["sections/header-group.json", "sections/footer-group.json", ...rows.map((r) => r.filename)];
}

import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { sql, tx } from "@/lib/db";
import { cached, TAGS } from "@/lib/data/cache";
import type { SectionData, TemplateJson, SectionGroupJson, ThemeSettings } from "./types";

/**
 * Theme JSON store.
 *
 * The storefront is driven by the same JSON the Shopify theme editor wrote
 * (templates/*.json, sections/*-group.json, config/settings_data.json,
 * locales). They live in the theme_files table and are edited from our admin
 * panel; section schemas are read-only code from /theme-snapshot.
 */

const SNAPSHOT_DIR = path.join(process.cwd(), "theme-snapshot");

/** Shopify prefixes generated JSON files with a block comment. */
export function parseThemeJson<T>(raw: string): T {
  const stripped = raw.replace(/^﻿?\s*\/\*[\s\S]*?\*\/\s*/, "");
  return JSON.parse(stripped) as T;
}

async function readSnapshot(filename: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(SNAPSHOT_DIR, filename), "utf8");
  } catch {
    return null;
  }
}

const readDb = cached(
  async (filename: string): Promise<string | null> => (await sql<{ content: string }>("SELECT content FROM theme_files WHERE filename = $1", [filename]))[0]?.content ?? null,
  "theme-file",
  [TAGS.theme],
);

/** Files only the code ships (section schemas, settings / locale schemas). Page content never falls back. */
const CODE_ONLY = /^(schemas\/|config\/settings_schema\.json$|locales\/[^/]+\.schema\.json$)/;

/** Raw theme file contents: the database; the read-only snapshot only for schemas. */
export async function readThemeFile(filename: string, opts: { noStore?: boolean } = {}): Promise<string | null> {
  const db = opts.noStore
    ? ((await sql<{ content: string }>("SELECT content FROM theme_files WHERE filename = $1", [filename]))[0]?.content ?? null)
    : await readDb(filename);
  return db ?? (CODE_ONLY.test(filename) ? readSnapshot(filename) : null);
}

export async function getTemplate(name: string): Promise<TemplateJson | null> {
  const raw = await readThemeFile(`templates/${name}.json`);
  return raw ? parseThemeJson<TemplateJson>(raw) : null;
}

export async function getSectionGroup(name: "header-group" | "footer-group"): Promise<SectionGroupJson | null> {
  const raw = await readThemeFile(`sections/${name}.json`);
  return raw ? parseThemeJson<SectionGroupJson>(raw) : null;
}

/** First section of a given type in a section group (header / footer). */
export async function getGroupSection(group: "header-group" | "footer-group", type: string): Promise<SectionData | null> {
  const g = await getSectionGroup(group);
  if (!g) return null;
  for (const id of g.order) {
    const s = g.sections[id];
    if (s && s.type === type && !s.disabled) return withDefaults({ id, ...s });
  }
  return null;
}

const SETTINGS_DEFAULTS: ThemeSettings = {
  logo: "",
  logo_width: 220,
  logo_width_mobile: 170,
  favicon: "",
  max_page_width: "90rem",
  min_page_margin: 20,
  background_color: "#FFFFFF",
  foreground_color: "#18181B",
  brand_color: "#10B981",
  success_color: "#E11D48",
  rating_color: "#FBBF24",
  input_corner_radius: 4,
};

export async function getThemeSettings(): Promise<ThemeSettings> {
  const raw = await readThemeFile("config/settings_data.json");
  const parsed = raw ? parseThemeJson<{ current?: Partial<ThemeSettings> | string; presets?: Record<string, Partial<ThemeSettings>> }>(raw) : {};
  let cur = parsed.current;
  if (typeof cur === "string") cur = parsed.presets?.[cur] ?? {};
  return { ...SETTINGS_DEFAULTS, ...(cur ?? {}) };
}

/** Ordered, enabled sections of a template. */
export function orderedSections(t: TemplateJson | null): SectionData[] {
  if (!t) return [];
  return t.order
    .map((id) => (t.sections[id] ? { id, ...t.sections[id] } : null))
    .filter((s): s is SectionData => Boolean(s) && !s!.disabled);
}

/** Ordered, enabled blocks of a section. */
export function orderedBlocks(s: SectionData) {
  const blocks = s.blocks ?? {};
  const order = s.block_order ?? Object.keys(blocks);
  return order
    .map((id) => (blocks[id] ? { id, ...blocks[id] } : null))
    .filter((b): b is NonNullable<typeof b> => Boolean(b) && !b!.disabled);
}

/* ------------------------- schema setting defaults ------------------------ */

export type SchemaSetting = { type: string; id?: string; label?: string; default?: unknown; info?: string; content?: string; options?: { value: string; label: string }[]; min?: number; max?: number; step?: number; unit?: string; placeholder?: string };
export type SchemaBlock = { type: string; name?: string; settings?: SchemaSetting[]; limit?: number };
export type SectionSchema = { name?: string; settings: SchemaSetting[]; blocks: SchemaBlock[] };
type SchemaFile = { settings: Record<string, unknown>; blocks: Record<string, Record<string, unknown>>; schema: SectionSchema };

const schemaCache = new Map<string, Promise<SchemaFile | null>>();
/** Section / block schemas are theme code, read from the snapshot (memoised per process). */
function loadSchema(kind: "sections" | "blocks", type: string): Promise<SchemaFile | null> {
  if (!/^[a-z0-9_-]+$/i.test(type)) return Promise.resolve(null);
  const key = `${kind}/${type}`;
  let p = schemaCache.get(key);
  if (!p) {
    p = readSnapshot(kind === "sections" ? `schemas/${type}.json` : `schemas/blocks/${type}.json`).then((snap) => (snap ? (JSON.parse(snap) as SchemaFile) : null));
    schemaCache.set(key, p);
  }
  return p;
}

/** `{% schema %}` of sections/<type>.liquid (live theme, else snapshot). */
export async function getSectionSchema(type: string): Promise<SectionSchema | null> {
  return (await loadSchema("sections", type))?.schema ?? null;
}

/** `{% schema %}` of a theme block (blocks/<type>.liquid). */
export async function getBlockSchema(type: string): Promise<SectionSchema | null> {
  return (await loadSchema("blocks", type))?.schema ?? null;
}

/** Defaults declared in a section's schema. */
export async function getSchemaDefaults(type: string): Promise<{ settings: Record<string, unknown>; blocks: Record<string, Record<string, unknown>> }> {
  const f = await loadSchema("sections", type);
  return { settings: f?.settings ?? {}, blocks: f?.blocks ?? {} };
}

/** Shopify uses a setting's schema default when the key is absent from the JSON. */
export async function withDefaults(section: SectionData): Promise<SectionData> {
  const d = await getSchemaDefaults(section.type);
  let blocks = section.blocks;
  if (section.blocks) {
    const entries = await Promise.all(
      Object.entries(section.blocks).map(async ([id, b]) => {
        // Section-defined block, else a theme block (blocks/<type>.liquid)
        const bd = d.blocks[b.type] ?? (await loadSchema("blocks", b.type))?.settings ?? {};
        return [id, { ...b, settings: { ...bd, ...(b.settings ?? {}) } as typeof b.settings }] as const;
      }),
    );
    blocks = Object.fromEntries(entries);
  }
  return { ...section, settings: { ...d.settings, ...(section.settings ?? {}) } as SectionData["settings"], blocks };
}

/** Ordered, enabled sections with schema defaults applied. */
export async function resolveSections(t: TemplateJson | null): Promise<SectionData[]> {
  return Promise.all(orderedSections(t).map(withDefaults));
}

/** Writes theme files (admin theme editor). */
export async function writeThemeFiles(files: { filename: string; content: string }[]): Promise<void> {
  for (const f of files) parseThemeJson(f.content); // reject invalid JSON before saving
  await tx(async (c) => {
    for (const f of files) {
      await c.query(
        "INSERT INTO theme_files (filename, content) VALUES ($1, $2) ON CONFLICT (filename) DO UPDATE SET content = EXCLUDED.content, updated_at = now()",
        [f.filename, f.content],
      );
    }
  });
}

/** Uncached read of a theme file for editing. */
export async function readThemeFileFresh(filename: string): Promise<string | null> {
  return readThemeFile(filename, { noStore: true });
}

import "server-only";
import { getSectionSchema, parseThemeJson, readThemeFileFresh } from "@/lib/theme/store";
import type { TemplateJson } from "@/lib/theme/types";

export interface EditorFieldDef {
  key: string;
  label: string;
  type: string;
  info?: string;
  options?: { value: string; label: string }[];
}

export interface EditorBlockItem {
  id: string;
  type: string;
  typeName: string;
  fields: EditorFieldDef[];
  values: Record<string, unknown>;
}

export interface EditorSectionItem {
  id: string;
  type: string;
  name: string;
  disabled: boolean;
  fields: EditorFieldDef[];
  values: Record<string, unknown>;
  blocks: EditorBlockItem[];
}

function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferType(key: string, val: unknown): string {
  if (typeof val === "boolean") return "checkbox";
  if (typeof val === "number") return "number";
  const k = key.toLowerCase();
  if (k.includes("image") || k.endsWith("_img")) return "image_picker";
  if (k.includes("color")) return "color";
  if (typeof val === "string" && /<\/?[a-z][\s\S]*>/i.test(val)) return "richtext";
  if (k.includes("body") || k.includes("desc") || k.includes("text") || k.includes("intro") || k.includes("subtitle") || k.includes("bullets") || k.includes("rows")) {
    return typeof val === "string" && val.length > 80 ? "textarea" : "text";
  }
  return "text";
}

export async function loadTemplateForEditor(filename: string): Promise<EditorSectionItem[]> {
  const raw = await readThemeFileFresh(filename);
  if (!raw) return [];
  const json = parseThemeJson<TemplateJson>(raw);
  const order = json.order ?? Object.keys(json.sections ?? {});

  const result: EditorSectionItem[] = [];
  for (const secId of order) {
    const sec = json.sections?.[secId];
    if (!sec) continue;
    const schema = await getSectionSchema(sec.type).catch(() => null);
    const settingsObj = (sec.settings ?? {}) as Record<string, unknown>;

    const schemaFields: EditorFieldDef[] = (schema?.settings ?? [])
      .filter((s) => Boolean(s.id))
      .map((s) => ({
        key: s.id!,
        label: s.label || humanizeKey(s.id!),
        type: s.type || "text",
        info: s.info,
        options: Array.isArray(s.options)
          ? s.options.map((o) => ({ value: String(o.value), label: String(o.label) }))
          : undefined,
      }));

    const seenKeys = new Set(schemaFields.map((f) => f.key));
    for (const [k, v] of Object.entries(settingsObj)) {
      if (!seenKeys.has(k)) {
        schemaFields.push({
          key: k,
          label: humanizeKey(k),
          type: inferType(k, v),
        });
      }
    }

    const blockOrder = sec.block_order ?? Object.keys(sec.blocks ?? {});
    const blocks: EditorBlockItem[] = [];
    for (const bid of blockOrder) {
      const blk = sec.blocks?.[bid];
      if (!blk) continue;
      const bSchema = schema?.blocks?.find((b) => b.type === blk.type);
      const bVals = (blk.settings ?? {}) as Record<string, unknown>;
      const bFields: EditorFieldDef[] = (bSchema?.settings ?? [])
        .filter((s) => Boolean(s.id))
        .map((s) => ({
          key: s.id!,
          label: s.label || humanizeKey(s.id!),
          type: s.type || "text",
          info: s.info,
          options: Array.isArray(s.options)
            ? s.options.map((o) => ({ value: String(o.value), label: String(o.label) }))
            : undefined,
        }));
      const seenB = new Set(bFields.map((f) => f.key));
      for (const [k, v] of Object.entries(bVals)) {
        if (!seenB.has(k)) {
          bFields.push({
            key: k,
            label: humanizeKey(k),
            type: inferType(k, v),
          });
        }
      }
      blocks.push({
        id: bid,
        type: blk.type,
        typeName: bSchema?.name || humanizeKey(blk.type),
        fields: bFields,
        values: bVals,
      });
    }

    result.push({
      id: secId,
      type: sec.type,
      name: schema?.name || humanizeKey(sec.type),
      disabled: Boolean(sec.disabled),
      fields: schemaFields,
      values: settingsObj,
      blocks,
    });
  }

  return result;
}

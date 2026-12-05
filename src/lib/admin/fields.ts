import "server-only";
import { richTextToHtml } from "@/lib/data/metafields";

/**
 * Metafield / metaobject field types → admin form values and back.
 * Used by the product, collection and metaobject editors.
 */

export type FieldDef = {
  key: string;
  name: string;
  type: string;
  description?: string | null;
  required?: boolean;
  /** metaobject_definition_id validation (for metaobject references). */
  metaobjectDefinitionId?: string | null;
  choices?: string[];
};

/** How a field type is edited in the panel. */
export type Widget =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "boolean"
  | "color"
  | "url"
  | "date"
  | "datetime"
  | "rating"
  | "select"
  | "product_refs"
  | "collection_refs"
  | "metaobject_refs"
  | "file_refs"
  | "json";

export function widgetFor(def: Pick<FieldDef, "type" | "choices">): Widget {
  const t = def.type;
  if (def.choices?.length && (t === "single_line_text_field" || t === "list.single_line_text_field")) return "select";
  switch (t) {
    case "single_line_text_field":
      return "text";
    case "multi_line_text_field":
      return "textarea";
    case "rich_text_field":
      return "richtext";
    case "number_integer":
    case "number_decimal":
      return "number";
    case "boolean":
      return "boolean";
    case "color":
      return "color";
    case "url":
      return "url";
    case "date":
      return "date";
    case "date_time":
      return "datetime";
    case "rating":
      return "rating";
    case "product_reference":
    case "list.product_reference":
      return "product_refs";
    case "collection_reference":
    case "list.collection_reference":
      return "collection_refs";
    case "metaobject_reference":
    case "list.metaobject_reference":
      return "metaobject_refs";
    case "file_reference":
    case "list.file_reference":
      return "file_refs";
    default:
      return "json";
  }
}

export const isList = (type: string) => type.startsWith("list.");

/* ------------------------------ rich text --------------------------------- */

/* Rich text is stored as HTML (Shopify rich-text JSON from older data still renders). */

/** Stored rich text (HTML, or Shopify rich-text JSON) → HTML shown in the editor textarea. */
export const richTextToEditable = (value: string | null | undefined) => (value ? richTextToHtml(value) : "");

/* ------------------------- value ⇄ form conversion ------------------------ */

/** Stored metafield value → string shown in the form control. */
export function toFormValue(type: string, value: string | null | undefined): string {
  if (value == null) return "";
  const w = widgetFor({ type });
  if (w === "richtext") return richTextToEditable(value);
  if (w === "rating") {
    try {
      return String((JSON.parse(value) as { value: string }).value ?? "");
    } catch {
      return value;
    }
  }
  if (w === "json") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return value;
}

/**
 * Form input → stored metafield / metaobject field value.
 * `raw` is the submitted string; reference widgets submit a JSON array of GIDs.
 * Returns null when the field should be cleared.
 */
export function fromFormValue(type: string, raw: string, extra?: { ratingMax?: string }): string | null {
  const w = widgetFor({ type });
  const v = raw.trim();
  switch (w) {
    case "richtext":
      return v || null;
    case "boolean":
      return v === "true" || v === "on" ? "true" : "false";
    case "number":
      if (!v) return null;
      if (!Number.isFinite(Number(v))) throw new Error(`"${v}" is not a number`);
      return type === "number_integer" ? String(Math.trunc(Number(v))) : v;
    case "rating": {
      if (!v) return null;
      const max = extra?.ratingMax || "5.0";
      return JSON.stringify({ value: v, scale_min: "1.0", scale_max: max });
    }
    case "product_refs":
    case "collection_refs":
    case "metaobject_refs":
    case "file_refs": {
      const ids = v ? (JSON.parse(v) as string[]).filter(Boolean) : [];
      if (!ids.length) return null;
      return isList(type) ? JSON.stringify(ids) : ids[0];
    }
    case "json":
      if (!v) return null;
      try {
        return JSON.stringify(JSON.parse(v));
      } catch {
        if (isList(type)) throw new Error(`Invalid JSON list: ${v.slice(0, 60)}`);
        return v;
      }
    default:
      return v || null;
  }
}

/** Reference GIDs held by a reference-type value. */
export function refIds(type: string, value: string | null | undefined): string[] {
  if (!value) return [];
  if (isList(type)) {
    try {
      return (JSON.parse(value) as string[]).filter(Boolean);
    } catch {
      return [];
    }
  }
  return [value];
}

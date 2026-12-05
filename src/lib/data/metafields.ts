import "server-only";
import { sql, gid, parseGid } from "@/lib/db";
import { loadFiles } from "./media";

/**
 * Metafields / metaobjects stored in Postgres with Shopify's serialisation
 * (lists are JSON arrays of GIDs; rich text is HTML or Shopify rich-text JSON).
 * Values resolve to the same shapes Liquid's `metafield.value` gives.
 */

export type MfImage = { url: string; alt: string; width: number; height: number };
/** A metaobject with its fields resolved to Liquid-like `.value`s. */
export type MetaObject = { id: string; handle: string; type: string; fields: Record<string, unknown> };
export type OwnerType = "product" | "collection" | "page" | "article" | "shop";

/** Liquid `metafield.value` for scalar types. */
export function parseValue(type: string, value: string | null): unknown {
  if (value == null) return null;
  if (type.startsWith("list.")) {
    try {
      const arr = JSON.parse(value) as unknown[];
      return arr.map((v) => parseValue(type.slice(5), typeof v === "string" ? v : JSON.stringify(v)));
    } catch {
      return [];
    }
  }
  switch (type) {
    case "rating": {
      try {
        const j = JSON.parse(value) as { value: string; scale_max: string; scale_min: string };
        return { rating: Number(j.value), scale_max: Number(j.scale_max), scale_min: Number(j.scale_min) };
      } catch {
        return null;
      }
    }
    case "number_integer":
    case "number_decimal":
      return Number(value);
    case "boolean":
      return value === "true";
    case "json":
    case "dimension":
    case "volume":
    case "weight":
    case "money":
    case "link":
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    default:
      return value;
  }
}

const REF_TYPES = new Set(["metaobject_reference", "product_reference", "collection_reference", "file_reference"]);
const baseType = (t: string) => (t.startsWith("list.") ? t.slice(5) : t);
export const isRefType = (t: string) => REF_TYPES.has(baseType(t));

function refIds(type: string, value: string | null | undefined): string[] {
  if (!value) return [];
  if (type.startsWith("list.")) {
    try {
      return (JSON.parse(value) as unknown[]).map(String);
    } catch {
      return [];
    }
  }
  return [value];
}

type Defs = Map<string, Map<string, string>>; // metaobject type → field key → field type
async function loadDefs(): Promise<Defs> {
  const rows = await sql<{ type: string; fields: { key: string; type: string }[] }>("SELECT type, fields FROM metaobject_definitions");
  return new Map(rows.map((r) => [r.type, new Map(r.fields.map((f) => [f.key, f.type]))]));
}

type RefSets = { mo: Set<number>; product: Set<number>; collection: Set<number>; file: Set<number> };
function collect(sets: RefSets, type: string, value: string | null | undefined) {
  const b = baseType(type);
  if (!REF_TYPES.has(b)) return;
  for (const g of refIds(type, value)) {
    const n = parseGid(g);
    if (n == null) continue;
    if (b === "metaobject_reference") sets.mo.add(n);
    else if (b === "product_reference") sets.product.add(n);
    else if (b === "collection_reference") sets.collection.add(n);
    else sets.file.add(n);
  }
}

type Resolved = { mo: Map<number, { handle: string; type: string; fields: Record<string, string> }>; product: Map<number, string>; collection: Map<number, string>; file: Awaited<ReturnType<typeof loadFiles>>; defs: Defs };

function resolveRef(r: Resolved, type: string, g: string): unknown {
  const n = parseGid(g);
  if (n == null) return null;
  switch (baseType(type)) {
    case "product_reference":
      return r.product.has(n) ? { handle: r.product.get(n)! } : null;
    case "collection_reference":
      return r.collection.has(n) ? { handle: r.collection.get(n)! } : null;
    case "file_reference":
      return r.file.get(n) ?? null;
    case "metaobject_reference": {
      const m = r.mo.get(n);
      if (!m) return null;
      const def = r.defs.get(m.type);
      const fields: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(m.fields)) {
        const ft = def?.get(k) ?? "single_line_text_field";
        fields[k] = valueOf(r, ft, v, false);
      }
      return { id: gid("Metaobject", n), handle: m.handle, type: m.type, fields } satisfies MetaObject;
    }
  }
  return null;
}

function valueOf(r: Resolved, type: string, value: string | null, nested = true): unknown {
  if (!isRefType(type)) return parseValue(type, value);
  // Metaobject fields referencing other metaobjects resolve one level deep only (like the old Storefront query).
  if (!nested && baseType(type) === "metaobject_reference") return type.startsWith("list.") ? refIds(type, value) : value;
  if (type.startsWith("list.")) return refIds(type, value).map((g) => resolveRef(r, type, g)).filter(Boolean);
  return value ? resolveRef(r, type, value) : null;
}

async function resolveRefs(sets: RefSets): Promise<Resolved> {
  const defs = await loadDefs();
  const mo = new Map<number, { handle: string; type: string; fields: Record<string, string> }>();
  if (sets.mo.size) {
    const rows = await sql<{ id: string; handle: string; type: string; fields: Record<string, string> }>(
      "SELECT id, handle, type, fields FROM metaobjects WHERE id = ANY($1::bigint[])",
      [[...sets.mo]],
    );
    for (const m of rows) {
      mo.set(Number(m.id), m);
      const def = defs.get(m.type);
      for (const [k, v] of Object.entries(m.fields)) {
        const ft = def?.get(k);
        if (ft && baseType(ft) !== "metaobject_reference") collect(sets, ft, v);
      }
    }
  }
  const [products, collections, files] = await Promise.all([
    sets.product.size ? sql<{ id: string; handle: string }>("SELECT id, handle FROM products WHERE id = ANY($1::bigint[]) AND status = 'active'", [[...sets.product]]) : [],
    sets.collection.size ? sql<{ id: string; handle: string }>("SELECT id, handle FROM collections WHERE id = ANY($1::bigint[]) AND published", [[...sets.collection]]) : [],
    loadFiles([...sets.file]),
  ]);
  return {
    mo,
    product: new Map(products.map((p) => [Number(p.id), p.handle])),
    collection: new Map(collections.map((c) => [Number(c.id), c.handle])),
    file: files,
    defs,
  };
}

/** `namespace.key` → resolved value, per owner id. `keys` limits to "namespace.key" entries. */
export async function resolveMetafields(owner: OwnerType, ids: number[], keys?: string[]): Promise<Map<number, Record<string, unknown>>> {
  const out = new Map<number, Record<string, unknown>>(ids.map((id) => [id, {}]));
  if (!ids.length) return out;
  const rows = await sql<{ owner_id: string; namespace: string; key: string; type: string; value: string }>(
    `SELECT owner_id, namespace, key, type, value FROM metafields
      WHERE owner_type = $1 AND owner_id = ANY($2::bigint[]) ${keys ? "AND (namespace || '.' || key) = ANY($3::text[])" : ""}`,
    keys ? [owner, ids, keys] : [owner, ids],
  );
  const sets: RefSets = { mo: new Set(), product: new Set(), collection: new Set(), file: new Set() };
  for (const m of rows) collect(sets, m.type, m.value);
  const r = await resolveRefs(sets);
  for (const m of rows) {
    const rec = out.get(Number(m.owner_id));
    if (rec) rec[`${m.namespace}.${m.key}`] = valueOf(r, m.type, m.value);
  }
  return out;
}

/** Metaobjects of a type, resolved (e.g. for a `metaobject_list` section setting). */
export async function getMetaobjects(type: string, handles?: string[]): Promise<MetaObject[]> {
  const rows = await sql<{ id: string; handle: string }>(
    `SELECT id, handle FROM metaobjects WHERE type = $1 ${handles ? "AND handle = ANY($2::text[])" : ""} ORDER BY id`,
    handles ? [type, handles] : [type],
  );
  if (!rows.length) return [];
  const sets: RefSets = { mo: new Set(rows.map((x) => Number(x.id))), product: new Set(), collection: new Set(), file: new Set() };
  const r = await resolveRefs(sets);
  const list = rows.map((x) => resolveRef(r, "metaobject_reference", gid("Metaobject", x.id)) as MetaObject);
  if (!handles) return list;
  const byHandle = new Map(list.map((m) => [m.handle, m]));
  return handles.map((h) => byHandle.get(h)).filter((m): m is MetaObject => Boolean(m));
}

/** Liquid `richtext` metafield / field → HTML. Stored HTML passes through; Shopify rich-text JSON is rendered. */
export function richTextToHtml(value: unknown): string {
  if (typeof value !== "string") return "";
  let doc: RtNode;
  try {
    doc = JSON.parse(value) as RtNode;
  } catch {
    return value;
  }
  if (!doc || typeof doc !== "object") return value;
  return renderRt(doc);
}
type RtNode = { type: string; value?: string; children?: RtNode[]; level?: number; listType?: string; url?: string; title?: string; target?: string; bold?: boolean; italic?: boolean };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function renderRt(n: RtNode): string {
  const kids = (n.children ?? []).map(renderRt).join("");
  switch (n.type) {
    case "root": return kids;
    case "paragraph": return `<p>${kids}</p>`;
    case "heading": return `<h${n.level ?? 2}>${kids}</h${n.level ?? 2}>`;
    case "list": return n.listType === "ordered" ? `<ol>${kids}</ol>` : `<ul>${kids}</ul>`;
    case "list-item": return `<li>${kids}</li>`;
    case "link": return `<a href="${esc(n.url ?? "")}"${n.title ? ` title="${esc(n.title)}"` : ""}${n.target ? ` target="${esc(n.target)}"` : ""}>${kids}</a>`;
    case "text": {
      let t = esc(n.value ?? "").replace(/\n/g, "<br>");
      if (n.bold) t = `<strong>${t}</strong>`;
      if (n.italic) t = `<em>${t}</em>`;
      return t;
    }
    default: return kids;
  }
}

/** Liquid `metafield | metafield_tag` for a rich_text field (Shopify wraps it in a div). */
export function metafieldTag(value: unknown): string {
  const html = richTextToHtml(value);
  return html ? `<div class="metafield-rich_text_field">${html}</div>` : "";
}

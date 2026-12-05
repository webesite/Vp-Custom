import "server-only";
import { sql } from "@/lib/db";
import { displayName, gid, idOf, like, offsetOf, paged, type PageInfo } from "./common";
import type { FieldDef } from "./fields";

type RawField = { key: string; name: string; type: string; description?: string | null; required?: boolean; validations?: { metaobject_type?: string; choices?: string[] } };

const defFrom = (f: RawField): FieldDef => ({
  key: f.key, name: f.name, type: f.type, description: f.description ?? null, required: f.required ?? false,
  metaobjectDefinitionId: f.validations?.metaobject_type ?? null, choices: f.validations?.choices,
});

/* --------------------------- metafield definitions ------------------------ */

export type MetafieldDefinition = FieldDef & { namespace: string; id: string };

/** Metafield definitions for an owner (drive the metafield editor). */
export async function metafieldDefinitions(ownerType: "PRODUCT" | "COLLECTION" | "SHOP" | "ARTICLE" | "PAGE"): Promise<MetafieldDefinition[]> {
  const rows = await sql<{ namespace: string; key: string; name: string; type: string; description: string | null; validations: RawField["validations"] }>(
    "SELECT namespace, key, name, type, description, validations FROM metafield_definitions WHERE owner_type = $1 ORDER BY position, namespace, key",
    [ownerType.toLowerCase()],
  );
  return rows.map((r) => ({ ...defFrom(r), namespace: r.namespace, id: `${ownerType}:${r.namespace}.${r.key}` }));
}

/* ------------------------------- metaobjects ------------------------------ */

/** `id` is the definition's type (used as metaobjectDefinitionId in field validations). */
export type MetaobjectDefinition = { id: string; type: string; name: string; displayNameKey: string | null; count: number; publishable: boolean; fields: FieldDef[] };

type RawDef = { type: string; name: string; display_name_key: string | null; fields: RawField[]; n: number };
const toDef = (d: RawDef): MetaobjectDefinition => ({ id: d.type, type: d.type, name: d.name, displayNameKey: d.display_name_key, count: d.n, publishable: false, fields: d.fields.map(defFrom) });
const DEF = "SELECT d.type, d.name, d.display_name_key, d.fields, (SELECT count(*)::int FROM metaobjects WHERE type = d.type) AS n FROM metaobject_definitions d";

export async function metaobjectDefinitions(): Promise<MetaobjectDefinition[]> {
  return (await sql<RawDef>(`${DEF} ORDER BY d.name`)).map(toDef);
}

export async function metaobjectDefinitionByType(type: string): Promise<MetaobjectDefinition | null> {
  const r = (await sql<RawDef>(`${DEF} WHERE d.type = $1`, [type]))[0];
  return r ? toDef(r) : null;
}

export const metaobjectDefinitionById = metaobjectDefinitionByType;

export type MetaobjectEntry = { id: string; handle: string; displayName: string; updatedAt: string; fields: Record<string, { type: string; value: string | null }> };

type RawEntry = { id: string; handle: string; type: string; fields: Record<string, string>; updated_at: Date; display_name_key: string | null; defs: RawField[] };
const ENTRY = "SELECT m.id, m.handle, m.type, m.fields, m.updated_at, d.display_name_key, d.fields AS defs FROM metaobjects m JOIN metaobject_definitions d ON d.type = m.type";
const toEntry = (e: RawEntry): MetaobjectEntry => {
  const types = new Map(e.defs.map((f) => [f.key, f.type]));
  return {
    id: gid("Metaobject", e.id),
    handle: e.handle,
    displayName: displayName(e.fields, e.display_name_key, e.handle),
    updatedAt: e.updated_at.toISOString(),
    fields: Object.fromEntries([...new Set([...types.keys(), ...Object.keys(e.fields)])].map((k) => [k, { type: types.get(k) ?? "single_line_text_field", value: e.fields[k] ?? null }])),
  };
};

export async function listMetaobjects(type: string, opts: { after?: string | null; query?: string; first?: number } = {}): Promise<{ rows: MetaobjectEntry[]; pageInfo: PageInfo }> {
  const size = opts.first ?? 50;
  const offset = offsetOf(opts);
  const rows = opts.query
    ? await sql<RawEntry>(`${ENTRY} WHERE m.type = $1 AND (m.handle ILIKE $2 OR m.fields::text ILIKE $2) ORDER BY m.updated_at DESC, m.id DESC OFFSET $3 LIMIT $4`, [type, like(opts.query), offset, size + 1])
    : await sql<RawEntry>(`${ENTRY} WHERE m.type = $1 ORDER BY m.updated_at DESC, m.id DESC OFFSET $2 LIMIT $3`, [type, offset, size + 1]);
  return paged(rows.map(toEntry), offset, size);
}

export async function getMetaobject(id: string): Promise<(MetaobjectEntry & { type: string }) | null> {
  const r = (await sql<RawEntry>(`${ENTRY} WHERE m.id = $1`, [idOf(id, "Metaobject")]))[0];
  return r ? { ...toEntry(r), type: r.type } : null;
}

const cleanHandle = (h: string) => h.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

async function freeHandle(type: string, base: string, exceptId = 0): Promise<string> {
  for (let i = 0; i < 500; i++) {
    const h = i ? `${base}-${i}` : base;
    if (!(await sql("SELECT 1 FROM metaobjects WHERE type = $1 AND handle = $2 AND id <> $3", [type, h, exceptId])).length) return h;
  }
  throw new Error("Could not find a free handle.");
}

export async function updateMetaobject(id: string, handle: string, fields: { key: string; value: string | null }[]): Promise<void> {
  const n = idOf(id, "Metaobject");
  const cur = (await sql<{ type: string; handle: string; fields: Record<string, string> }>("SELECT type, handle, fields FROM metaobjects WHERE id = $1", [n]))[0];
  if (!cur) throw new Error("Entry not found.");
  const next = { ...cur.fields };
  for (const f of fields) {
    if (f.value == null || f.value === "") delete next[f.key];
    else next[f.key] = f.value;
  }
  let h = cur.handle;
  if (handle && cleanHandle(handle) !== cur.handle) {
    h = cleanHandle(handle);
    if ((await sql("SELECT 1 FROM metaobjects WHERE type = $1 AND handle = $2 AND id <> $3", [cur.type, h, n])).length) throw new Error(`Handle "${h}" is already used.`);
  }
  await sql("UPDATE metaobjects SET handle = $2, fields = $3, updated_at = now() WHERE id = $1", [n, h, JSON.stringify(next)]);
}

export async function createMetaobject(type: string, fields: { key: string; value: string | null }[], opts: { handle?: string } = {}): Promise<string> {
  const def = await metaobjectDefinitionByType(type);
  if (!def) throw new Error("Unknown metaobject type.");
  const vals: Record<string, string> = {};
  for (const f of fields) if (f.value != null && f.value !== "") vals[f.key] = f.value;
  const label = def.displayNameKey ? vals[def.displayNameKey] : "";
  const base = cleanHandle(opts.handle || (label ? label.replace(/<[^>]*>/g, " ").slice(0, 60) : "") || `${type}-${Date.now().toString(36)}`);
  const handle = await freeHandle(type, base || type);
  const r = await sql<{ id: string }>("INSERT INTO metaobjects (type, handle, fields) VALUES ($1, $2, $3) RETURNING id", [type, handle, JSON.stringify(vals)]);
  return gid("Metaobject", r[0].id);
}

/** Deletes the entry and removes it from every list reference. */
export async function deleteMetaobject(id: string): Promise<void> {
  const n = idOf(id, "Metaobject");
  const g = gid("Metaobject", n);
  await sql("DELETE FROM metafields WHERE type = 'metaobject_reference' AND value = $1", [g]);
  await sql(
    `UPDATE metafields SET value = (SELECT coalesce(jsonb_agg(x), '[]'::jsonb)::text FROM jsonb_array_elements_text(value::jsonb) x WHERE x <> $1), updated_at = now()
      WHERE type = 'list.metaobject_reference' AND value::jsonb ? $1`,
    [g],
  );
  await sql("DELETE FROM metafields WHERE type = 'list.metaobject_reference' AND value = '[]'");
  await sql("DELETE FROM metaobjects WHERE id = $1", [n]);
}

/** id + display name of every entry of a definition (reference pickers). */
export async function metaobjectOptions(definitionId: string): Promise<{ id: string; label: string }[]> {
  const { rows } = await listMetaobjects(definitionId, { first: 2000 });
  return rows.map((r) => ({ id: r.id, label: r.displayName }));
}

import "server-only";
import type { PoolClient } from "pg";
import { sql, gid, parseGid, type GidType } from "@/lib/db";

/** Offset pagination with the same shape the admin Pager reads. Cursors are offsets. */
export type PageInfo = { hasNextPage: boolean; endCursor: string | null; hasPreviousPage?: boolean; startCursor?: string | null };
export const PAGE = 50;

export function offsetOf(opts: { after?: string | null; before?: string | null }): number {
  return Math.max(0, Number(opts.before ?? opts.after ?? 0) || 0);
}

/** `rows` fetched with LIMIT size+1. */
export function paged<T>(rows: T[], offset: number, size = PAGE): { rows: T[]; pageInfo: PageInfo } {
  return {
    rows: rows.slice(0, size),
    pageInfo: {
      hasNextPage: rows.length > size,
      endCursor: String(offset + size),
      hasPreviousPage: offset > 0,
      startCursor: String(Math.max(0, offset - size)),
    },
  };
}

/** Numeric id of a gid (gid://vappods/Product/123 → "123"). */
export const legacyId = (g: string) => g.split("/").pop() ?? g;

export function idOf(g: string, type: GidType): number {
  const n = parseGid(g, type) ?? (/^\d+$/.test(g) ? Number(g) : null);
  if (n == null) throw new Error(`Invalid ${type} id`);
  return n;
}
export { gid };

/** ILIKE pattern for a free-text search. */
export const like = (q: string) => `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;

/** Shopify-style handle from a title. */
export const handleize = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/['"]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 200);

export function cleanHandle(h: string, fallbackTitle = ""): string {
  const v = handleize(h || fallbackTitle);
  if (!v) throw new Error("Handle is required.");
  return v;
}

/** First free handle (`x`, `x-1`, `x-2`…) in a table. */
export async function uniqueHandle(table: "products" | "collections" | "pages", base: string, exceptId?: number): Promise<string> {
  for (let i = 0; i < 500; i++) {
    const h = i ? `${base}-${i}` : base;
    const rows = await sql(`SELECT 1 FROM ${table} WHERE handle = $1 AND id <> $2`, [h, exceptId ?? 0]);
    if (!rows.length) return h;
  }
  throw new Error("Could not find a free handle.");
}

export type MetafieldValue = { id: string; namespace: string; key: string; type: string; value: string };
export type OwnerType = "product" | "collection" | "page" | "article" | "shop";
export type MetafieldInput = { ownerType: OwnerType; ownerId: number; namespace: string; key: string; type: string; value: string };

export async function getMetafields(ownerType: OwnerType, ownerId: number): Promise<MetafieldValue[]> {
  const rows = await sql<{ namespace: string; key: string; type: string; value: string }>(
    "SELECT namespace, key, type, value FROM metafields WHERE owner_type = $1 AND owner_id = $2 ORDER BY namespace, key",
    [ownerType, ownerId],
  );
  return rows.map((r) => ({ id: `${ownerType}:${ownerId}:${r.namespace}.${r.key}`, ...r }));
}

export async function setMetafields(list: MetafieldInput[], c?: PoolClient): Promise<void> {
  for (const m of list) {
    const q = `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value) VALUES ($1,$2,$3,$4,$5,$6)
               ON CONFLICT (owner_type, owner_id, namespace, key) DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`;
    const p = [m.ownerType, m.ownerId, m.namespace, m.key, m.type, m.value];
    if (c) await c.query(q, p);
    else await sql(q, p);
  }
}

export async function deleteMetafields(list: { ownerType: OwnerType; ownerId: number; namespace: string; key: string }[], c?: PoolClient): Promise<void> {
  for (const m of list) {
    const q = "DELETE FROM metafields WHERE owner_type = $1 AND owner_id = $2 AND namespace = $3 AND key = $4";
    const p = [m.ownerType, m.ownerId, m.namespace, m.key];
    if (c) await c.query(q, p);
    else await sql(q, p);
  }
}

/** Applies the changed metafields of an editor form (see formFields.changedFields). */
export async function applyMetafieldChanges(ownerType: OwnerType, ownerId: number, changes: { key: string; type: string; value: string | null }[]): Promise<number> {
  const mf = changes.map((c) => {
    const dot = c.key.indexOf(".");
    if (dot < 1) throw new Error(`Invalid metafield key ${c.key}`);
    return { ...c, namespace: c.key.slice(0, dot), k: c.key.slice(dot + 1) };
  });
  await setMetafields(mf.filter((m) => m.value !== null).map((m) => ({ ownerType, ownerId, namespace: m.namespace, key: m.k, type: m.type, value: m.value! })));
  await deleteMetafields(mf.filter((m) => m.value === null).map((m) => ({ ownerType, ownerId, namespace: m.namespace, key: m.k })));
  return mf.length;
}

export async function audit(action: string, entity: string, entityId: string | number, detail?: unknown): Promise<void> {
  await sql("INSERT INTO audit_log (action, entity, entity_id, detail) VALUES ($1,$2,$3,$4)", [action, entity, String(entityId), detail == null ? null : JSON.stringify(detail)]).catch(() => {});
}

/** Labels for product / collection / metaobject / file GIDs (reference pickers). */
export async function nodeLabels(ids: string[]): Promise<Record<string, string>> {
  const by: Record<string, number[]> = {};
  for (const g of ids) {
    const m = /^gid:\/\/vappods\/([A-Za-z]+)\/(\d+)$/.exec(g);
    if (m) (by[m[1]] ??= []).push(Number(m[2]));
  }
  const out: Record<string, string> = {};
  if (by.Product?.length) for (const r of await sql<{ id: string; title: string }>("SELECT id, title FROM products WHERE id = ANY($1::bigint[])", [by.Product])) out[gid("Product", r.id)] = r.title;
  if (by.Collection?.length) for (const r of await sql<{ id: string; title: string }>("SELECT id, title FROM collections WHERE id = ANY($1::bigint[])", [by.Collection])) out[gid("Collection", r.id)] = r.title;
  if (by.MediaImage?.length) for (const r of await sql<{ id: string; filename: string }>("SELECT id, filename FROM files WHERE id = ANY($1::bigint[])", [by.MediaImage])) out[gid("MediaImage", r.id)] = r.filename;
  if (by.Metaobject?.length) {
    const rows = await sql<{ id: string; handle: string; fields: Record<string, string>; display_name_key: string | null }>(
      "SELECT m.id, m.handle, m.fields, d.display_name_key FROM metaobjects m JOIN metaobject_definitions d ON d.type = m.type WHERE m.id = ANY($1::bigint[])",
      [by.Metaobject],
    );
    for (const r of rows) out[gid("Metaobject", r.id)] = displayName(r.fields, r.display_name_key, r.handle);
  }
  return out;
}

export function displayName(fields: Record<string, string>, key: string | null, handle: string): string {
  const v = key ? fields[key] : null;
  if (!v) return handle;
  const t = v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return t.length > 80 ? t.slice(0, 77) + "…" : t || handle;
}

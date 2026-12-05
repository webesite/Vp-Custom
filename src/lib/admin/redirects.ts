import "server-only";
import { sql } from "@/lib/db";
import { like, offsetOf, paged, type PageInfo } from "./common";

export type Redirect = { id: string; path: string; target: string };

export async function listRedirects(opts: { query?: string; after?: string | null } = {}): Promise<{ rows: Redirect[]; pageInfo: PageInfo }> {
  const offset = offsetOf(opts);
  const rows = opts.query
    ? await sql<Redirect>("SELECT id::text, path, target FROM redirects WHERE path ILIKE $1 OR target ILIKE $1 ORDER BY path OFFSET $2 LIMIT 101", [like(opts.query), offset])
    : await sql<Redirect>("SELECT id::text, path, target FROM redirects ORDER BY path OFFSET $1 LIMIT 101", [offset]);
  return paged(rows, offset, 100);
}

const normPath = (p: string) => {
  const v = p.trim().replace(/\/+$/, "") || "/";
  if (!v.startsWith("/") || v.startsWith("//")) throw new Error("The old path must start with /");
  return v;
};
const normTarget = (t: string) => {
  const v = t.trim();
  if (!(v.startsWith("/") && !v.startsWith("//")) && !/^https?:\/\//i.test(v)) throw new Error("The target must be a path (/…) or a full URL");
  return v;
};

export async function createRedirect(path: string, target: string): Promise<void> {
  const p = normPath(path);
  if ((await sql("SELECT 1 FROM redirects WHERE lower(path) = lower($1)", [p])).length) throw new Error(`A redirect for ${p} already exists.`);
  await sql("INSERT INTO redirects (path, target) VALUES ($1, $2)", [p, normTarget(target)]);
}

export async function updateRedirect(id: string, path: string, target: string): Promise<void> {
  const p = normPath(path);
  if ((await sql("SELECT 1 FROM redirects WHERE lower(path) = lower($1) AND id <> $2", [p, Number(id)])).length) throw new Error(`A redirect for ${p} already exists.`);
  await sql("UPDATE redirects SET path = $2, target = $3 WHERE id = $1", [Number(id), p, normTarget(target)]);
}

export async function deleteRedirect(id: string): Promise<void> {
  await sql("DELETE FROM redirects WHERE id = $1", [Number(id)]);
}

import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";

/**
 * URL redirects (admin → Redirects). Like Shopify, a redirect only applies
 * when the old URL would otherwise 404, so this runs from not-found branches.
 */
export const findRedirect = cached(
  async (path: string): Promise<string | null> => {
    let clean = path;
    try {
      clean = decodeURI(path);
    } catch {}
    clean = clean.replace(/\/+$/, "") || "/";
    const rows = await sql<{ target: string }>("SELECT target FROM redirects WHERE lower(path) = lower($1) LIMIT 1", [clean]);
    return rows[0]?.target ?? null;
  },
  "redirect",
  [TAGS.redirects],
);

/** notFound(), unless a redirect exists for the path (301 like Shopify). */
export async function redirectOrNotFound(path: string): Promise<never> {
  const target = await findRedirect(path);
  if (target) permanentRedirect(target);
  notFound();
}

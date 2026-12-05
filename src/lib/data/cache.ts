import "server-only";
import { unstable_cache } from "next/cache";

/** Cache tags used across the app (purged by admin saves). */
export const TAGS = {
  theme: "theme",
  products: "products",
  collections: "collections",
  menus: "menus",
  pages: "pages",
  blogs: "blogs",
  metaobjects: "metaobjects",
  shop: "shop",
  redirects: "redirects",
} as const;

/**
 * Database reads are cached by Next under tags and purged on admin save
 * (lib/admin/purge.ts). Arguments are part of the cache key.
 */
export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, tags: string[]): (...args: A) => Promise<R> {
  return unstable_cache(fn, [key], { tags });
}

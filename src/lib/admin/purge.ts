import "server-only";
import { revalidateTag } from "next/cache";
import { TAGS } from "@/lib/data/cache";

/**
 * Cache invalidation for admin saves (and the manual /api/revalidate purge).
 * Metaobjects (reviews, FAQs, specs, feature cards) are resolved inside product
 * and collection queries, so they purge those tags too.
 */
export type PurgeScope =
  | { kind: "product"; handle?: string }
  | { kind: "collection"; handle?: string }
  | { kind: "metaobject" }
  | { kind: "theme" }
  | { kind: "menu" }
  | { kind: "page" }
  | { kind: "blog" }
  | { kind: "shop" }
  | { kind: "redirect" }
  | { kind: "all" };

export function tagsFor(scope: PurgeScope): string[] {
  switch (scope.kind) {
    case "product":
      return [TAGS.products, TAGS.collections, ...(scope.handle ? [`product:${scope.handle}`] : [])];
    case "collection":
      return [TAGS.collections, ...(scope.handle ? [`collection:${scope.handle}`] : [])];
    case "metaobject":
      return [TAGS.metaobjects, TAGS.products, TAGS.collections];
    case "theme":
      return [TAGS.theme];
    case "menu":
      return [TAGS.menus];
    case "page":
      return [TAGS.pages];
    case "blog":
      return [TAGS.blogs];
    case "shop":
      return [TAGS.shop];
    case "redirect":
      return [TAGS.redirects];
    case "all":
      return Object.values(TAGS);
  }
}

export function purge(...scopes: PurgeScope[]): string[] {
  const tags = [...new Set(scopes.flatMap(tagsFor))];
  for (const t of tags) {
    try {
      revalidateTag(t, { expire: 0 });
    } catch (e) {
      console.warn(`[purge] ${t}:`, (e as Error).message);
    }
  }
  return tags;
}

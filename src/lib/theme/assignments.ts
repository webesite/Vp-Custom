import "server-only";
import { getTemplate } from "./store";
import type { TemplateJson } from "./types";

type Kind = "collection" | "product" | "page" | "blog" | "article";

/**
 * Resolves `templates/<kind>.<suffix>.json`, falling back to `<kind>.json` like Shopify.
 * The suffix is the resource's "Theme template" field (template_suffix column).
 */
export async function getResourceTemplate(kind: Kind, suffix: string | null | undefined): Promise<{ name: string; template: TemplateJson | null }> {
  if (suffix) {
    const t = await getTemplate(`${kind}.${suffix}`);
    if (t) return { name: `${kind}.${suffix}`, template: t };
  }
  return { name: kind, template: await getTemplate(kind) };
}

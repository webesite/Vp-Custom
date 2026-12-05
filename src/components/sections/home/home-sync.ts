import { parseGid, sql } from "@/lib/db";
import { getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getContentItems, type ContentItem } from "@/lib/data/site-config";

export async function findHomeSection(keys: string[]): Promise<ContentItem | null> {
  const items = await getContentItems("home_section").catch(() => []);
  for (const k of keys) {
    const found = items.find((m) => m.fields.section_key === k || m.handle === k);
    if (found) return found;
  }
  return null;
}

export function parseJsonList(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export async function resolveHomeSectionProducts(item: ContentItem | null): Promise<CardProduct[]> {
  if (!item) return [];
  const refs = parseJsonList(item.fields.products);
  if (!refs.length) return [];

  const ids: number[] = [];
  const directHandles: string[] = [];
  for (const r of refs) {
    const n = parseGid(r, "Product");
    if (n !== null) ids.push(n);
    else if (/^\d+$/.test(r)) ids.push(Number(r));
    else directHandles.push(r);
  }

  let handles = [...directHandles];
  if (ids.length) {
    const rows = await sql<{ id: string; handle: string }>(
      "SELECT id::text, handle FROM products WHERE id = ANY($1::bigint[])",
      [ids],
    ).catch(() => []);
    const byId = new Map(rows.map((r) => [Number(r.id), r.handle]));
    const resolved = ids.map((id) => byId.get(id)).filter((h): h is string => Boolean(h));
    handles = [...resolved, ...directHandles];
  }

  if (!handles.length) return [];
  return getProductsByHandles(handles);
}

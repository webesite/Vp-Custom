import "server-only";
import { sql } from "@/lib/db";
import { VISIBLE } from "./products";

/** Words that describe the device itself, not the model ("OXVA Xlim 4 Pod Kit" → model "Xlim 4"). */
const KIT_WORDS = /\b(pod\s*kit|starter\s*kit|device\s*kit|kit|device|pod\s*system|starter)\b/gi;
const ACCESSORY = /\b(pods?|cartridges?|coils?|replacement|refills?)\b/i;

/**
 * Pods / coils / cartridges that fit a device, found by name: same model name and an accessory word
 * ("JUUL 2 Starter Kit" → "JUUL 2 … Pods"). Used when the product has no add-ons picked in the admin.
 */
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "OXVA VPrime 2 Pod Kit" → "VPrime 2", "Juul 2 Device UAE Slate Grey" → "Juul 2", "JUUL 1 Device Kit - Slate Grey" → "JUUL 1". */
export function modelName(title: string, vendor: string) {
  let t = title.split(/\s[—–|(-]\s|\s?[—|(]/)[0];
  if (vendor && new RegExp(`^${esc(vendor)}\\s+\\S`, "i").test(t) && !/^juul$/i.test(vendor)) t = t.slice(vendor.length);
  const words = t.replace(KIT_WORDS, " ").trim().split(/\s+/).filter(Boolean);
  const num = words.findIndex((w) => /\d/.test(w));
  return (num >= 0 && num < 3 ? words.slice(0, num + 1) : words.slice(0, 3)).join(" ");
}

/**
 * Pods / coils / cartridges that fit a device, found by name: same model name and an accessory word
 * ("JUUL 2 Starter Kit" → "JUUL 2 … Pods"); bundles are skipped. Used when no add-ons are picked in the admin.
 */
export async function matchingAddonHandles(title: string, vendor: string, selfHandle: string, limit = 4): Promise<string[]> {
  if (ACCESSORY.test(title.replace(KIT_WORDS, "")) || /bundle/i.test(title)) return []; // itself a pod / coil pack
  const model = modelName(title, vendor);
  if (model.length < 3) return [];
  // "X 1" devices also take pods named just "X …" (e.g. JUUL 1 → "JUUL Pods …")
  const base = /\s1$/.test(model) ? model.replace(/\s1$/, "") : "";
  const rows = await sql<{ handle: string; title: string; available: boolean }>(
    `SELECT p.handle, p.title, EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND (NOT coalesce(v.track_inventory, false) OR coalesce(v.inventory_qty, 0) > 0)) AS available
       FROM products p WHERE ${VISIBLE} AND p.handle <> $2 AND p.title ILIKE '%' || $1 || '%' ORDER BY p.created_at DESC LIMIT 60`,
    [base || model, selfHandle],
  ).catch(() => []);
  // the model name may not be followed by another model number ("JUUL" must not pick "JUUL 2 …")
  const fits = [new RegExp(`\\b${esc(model)}\\b(?!\\s*\\d)`, "i"), ...(base ? [new RegExp(`\\b${esc(base)}\\b(?!\\s*\\d)`, "i")] : [])];
  return rows
    .filter((r) => ACCESSORY.test(r.title) && !/bundle|device|kit\b/i.test(r.title) && fits.some((re) => re.test(r.title)))
    .sort((a, b) => Number(b.available) - Number(a.available))
    .slice(0, limit)
    .map((r) => r.handle);
}

/** Matching rules for "Complete your kit" (no server imports, so they can be tested alone). */
type P = { title: string; vendor: string; productType: string; variant: { available: boolean } | null };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const isKit = (p: P) => /\bkit\b/i.test(p.title);
export const isAddon = (p: P) => !isKit(p) && /\b(pods?|coils?|cartridges?|tanks?|batter(y|ies)|chargers?|cables?|cases?|lanyards?)\b/i.test(`${p.title} ${p.productType}`);

/** The kit's series name: its title without the brand and "Pod Kit" (e.g. "Caliburn G5"). */
export function series(kit: P): string {
  return kit.title
    .replace(new RegExp(`^${escapeRe(kit.vendor.trim())}\\s+`, "i"), "")
    .replace(/\b(pod\s+)?kit\b.*$/i, "")
    .trim()
    .toLowerCase();
}

/** Add-on for a kit: same brand, in stock, and its title names the kit's full series (so "Caliburn G4 Pods" never pairs with a G5 kit). */
export function matchAddon<T extends P>(kit: P, addons: T[]): T | undefined {
  const full = series(kit);
  if (full.length < 3) return undefined;
  const re = new RegExp(`(^|\\s)${full.split(/\s+/).map(escapeRe).join("\\s+")}(\\s|$)`, "i");
  return addons.find((a) => a.vendor.trim().toLowerCase() === kit.vendor.trim().toLowerCase() && a.variant?.available && re.test(a.title));
}

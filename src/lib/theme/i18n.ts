import "server-only";
import { cache } from "react";
import { readThemeFile, parseThemeJson } from "./store";

type Dict = { [k: string]: string | Dict };

/** Theme locale strings (locales/en.default.json), editable in Shopify's language editor. */
export const getLocale = cache(async (): Promise<Dict> => {
  const raw = await readThemeFile("locales/en.default.json");
  return raw ? parseThemeJson<Dict>(raw) : {};
});

export function translate(dict: Dict, key: string, vars: Record<string, string | number> = {}): string {
  let node: string | Dict | undefined = dict;
  for (const part of key.split(".")) node = typeof node === "object" ? node[part] : undefined;
  if (node && typeof node === "object" && "count" in vars) {
    node = (vars.count === 1 ? node.one : node.other) ?? node.other;
  }
  if (typeof node !== "string") return key;
  return node.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export async function getT() {
  const dict = await getLocale();
  return (key: string, vars?: Record<string, string | number>) => translate(dict, key, vars);
}

import type { Settings } from "./types";

/**
 * Helpers that mimic Liquid's handling of section settings
 * (blank checks, `shopify://` resource references, defaults).
 */


export const str = (s: Settings | undefined, k: string, d = ""): string => {
  const v = s?.[k];
  if (v === null || v === undefined || v === "") return d;
  return String(v);
};

export const num = (s: Settings | undefined, k: string, d = 0): number => {
  const v = s?.[k];
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && v !== "" && v != null ? n : d;
};

export const bool = (s: Settings | undefined, k: string, d = false): boolean => {
  const v = s?.[k];
  if (v === undefined || v === null || v === "") return d;
  return v === true || v === "true";
};

export const list = (s: Settings | undefined, k: string): string[] => {
  const v = s?.[k];
  return Array.isArray(v) ? v.map(String) : [];
};

export const isBlank = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** `shopify://shop_images/foo.png` → our media URL (`/media/foo.png?v=1`; `width=` resizes). Absolute URLs pass through. */
export function imageUrl(ref: string | undefined | null, width?: number): string {
  if (!ref) return "";
  let url = ref;
  if (ref.startsWith("shopify://shop_images/")) url = `/media/${encodeURIComponent(ref.slice("shopify://shop_images/".length))}?v=1`;
  else if (ref.startsWith("//")) url = `https:${ref}`;
  if (width && (url.startsWith("/media/") || /\/cdn\/shop\/|cdn\.shopify\.com/.test(url))) {
    url += `${url.includes("?") ? "&" : "?"}width=${width}`;
  }
  return url;
}

/** `shopify://collections/x` → `/collections/x` (url settings). */
export function linkUrl(ref: string | undefined | null, fallback = ""): string {
  if (!ref) return fallback;
  const m = /^shopify:\/\/(collections|products|pages|blogs|articles)\/(.+)$/.exec(ref);
  if (m) {
    if (m[1] === "articles") return `/blogs/${m[2]}`;
    return `/${m[1]}/${m[2]}`;
  }
  if (ref === "shopify://collections") return "/collections/all";
  if (ref.startsWith("https://vappods.ae")) return ref.slice("https://vappods.ae".length) || "/";
  return ref;
}

/** Handle referenced by a `collection` / `product` setting (`handle` or `shopify://…/handle`). */
export function refHandle(ref: string | undefined | null): string {
  if (!ref) return "";
  return ref.replace(/^shopify:\/\/[a-z_]+\//, "");
}

/** Theme asset (`'foo.png' | asset_url`) → served from /public/assets. */
export const assetUrl = (name: string) => `/assets/${name}`;

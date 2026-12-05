import "server-only";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";

export type MenuLink = { title: string; url: string; items: MenuLink[] };

const SHOP_HOSTS = /^https?:\/\/(?:www\.)?(?:vappods\.ae|[a-z0-9-]+\.myshopify\.com)/i;

/** Absolute URLs on the shop domain become site-relative. */
export function relativeUrl(url: string | null | undefined): string {
  if (!url) return "#";
  const rel = url.replace(SHOP_HOSTS, "");
  return rel === "" ? "/" : rel;
}

const mapItem = (i: { title: string; url?: string | null; items?: unknown[] }): MenuLink => ({
  title: i.title,
  url: relativeUrl(i.url),
  items: ((i.items ?? []) as { title: string; url?: string | null; items?: unknown[] }[]).map(mapItem),
});

export const getMenu = cached(
  async (handle: string | undefined | null): Promise<MenuLink[]> => {
    if (!handle) return [];
    const rows = await sql<{ items: { title: string; url: string; items?: unknown[] }[] }>("SELECT items FROM menus WHERE handle = $1", [handle]);
    return (rows[0]?.items ?? []).map(mapItem);
  },
  "menu",
  [TAGS.menus],
);

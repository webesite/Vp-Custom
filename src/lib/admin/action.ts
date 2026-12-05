import "server-only";
import { redirect } from "next/navigation";
import { requireAdmin } from "./auth";

/** Only same-panel return paths are honoured. */
export function safeBack(v: FormDataEntryValue | null, fallback = "/admin"): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("//") ? s : fallback;
}

export function withParam(path: string, key: string, value: string): string {
  const u = new URL(path, "http://x");
  u.searchParams.delete("ok");
  u.searchParams.delete("err");
  u.searchParams.set(key, value.slice(0, 400));
  return u.pathname + u.search;
}

/**
 * Runs an admin mutation from a form action: checks the session, then redirects
 * back with ?ok=… or ?err=… (shown by <Notice/>). `fn` may return a different
 * destination via { to }.
 */
export async function runAdminAction(back: string, fn: () => Promise<string | { message?: string; to?: string } | void>): Promise<never> {
  let dest: string;
  try {
    await requireAdmin();
    const r = await fn();
    const message = typeof r === "string" ? r : (r?.message ?? "Saved.");
    dest = withParam(typeof r === "object" && r?.to ? r.to : back, "ok", message);
  } catch (e) {
    dest = withParam(back, "err", e instanceof Error ? e.message : String(e));
  }
  redirect(dest);
}

/* ----------------------------- form helpers ------------------------------- */

export const fstr = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};
export const fbool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const tagsFrom = (s: string) => [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))];

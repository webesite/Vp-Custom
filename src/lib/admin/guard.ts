import "server-only";
import { redirect } from "next/navigation";
import { getAuthState } from "./auth";

/** Page guard: unauthenticated visitors go to /admin/login. */
export async function guard(): Promise<void> {
  const s = await getAuthState().catch(() => null);
  if (!s?.authed) redirect("/admin/login");
}

/** Simple in-memory login throttle (per IP): 8 attempts / 10 minutes. */
const attempts = new Map<string, { n: number; until: number }>();
export function throttle(ip: string): void {
  const now = Date.now();
  const a = attempts.get(ip);
  if (a && a.until > now && a.n >= 8) throw new Error("Too many attempts. Try again in a few minutes.");
  if (!a || a.until <= now) attempts.set(ip, { n: 1, until: now + 10 * 60_000 });
  else a.n++;
}
export const clearThrottle = (ip: string) => attempts.delete(ip);

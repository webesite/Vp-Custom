import "server-only";
import * as webpush from "web-push";
import { sql } from "@/lib/db";

const PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";
const SUBJECT = process.env.VAPID_SUBJECT || "mailto:admin@vappods.ae";

let configured = false;
function ensureVapid() {
  if (configured || !PUBLIC_KEY || !PRIVATE_KEY) return;
  webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, PRIVATE_KEY);
  configured = true;
}

export const pushConfigured = () => Boolean(PUBLIC_KEY && PRIVATE_KEY);
export const vapidPublicKey = () => PUBLIC_KEY;

export async function savePushSubscription(sub: { endpoint: string; keys: Record<string, string> }, userId: string, sessionHash: string | null) {
  await sql(
    `INSERT INTO push_subscriptions (endpoint, keys, user_id, session_hash)
     VALUES ($1, $2::jsonb, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET keys = EXCLUDED.keys, user_id = EXCLUDED.user_id, session_hash = EXCLUDED.session_hash`,
    [sub.endpoint, JSON.stringify(sub.keys ?? {}), userId, sessionHash],
  );
}

export async function removePushSubscription(endpoint: string) {
  await sql("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
}

export async function notifyAdmins(payload: { title: string; body: string; url?: string }) {
  if (!pushConfigured()) return;
  ensureVapid();
  const subs = await sql<{ endpoint: string; keys: { p256dh?: string; auth?: string } }>("SELECT endpoint, keys FROM push_subscriptions");
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh || "", auth: s.keys.auth || "" } }, JSON.stringify(payload));
      } catch (e: unknown) {
        const status = (e as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) await removePushSubscription(s.endpoint).catch(() => {});
      }
    }),
  );
}

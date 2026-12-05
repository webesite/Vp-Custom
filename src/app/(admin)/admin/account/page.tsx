import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/admin/auth";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { PERMISSIONS } from "@/lib/admin/staff-shared";
import { sql } from "@/lib/db";
import { PageHeader } from "../_components/ui";
import { AccountForms } from "./account-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: `My account | ${ADMIN_BRAND.adminTitle}` };

function deviceName(ua: string): string {
  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /opr\/|opera/i.test(ua)
      ? "Opera"
      : /chrome|crios/i.test(ua)
        ? "Chrome"
        : /firefox|fxios/i.test(ua)
          ? "Firefox"
          : /safari/i.test(ua)
            ? "Safari"
            : "Browser";
  const os = /iphone/i.test(ua)
    ? "iPhone"
    : /ipad/i.test(ua)
      ? "iPad"
      : /android/i.test(ua)
        ? "Android"
        : /mac os x|macintosh/i.test(ua)
          ? "Mac"
          : /windows/i.test(ua)
            ? "Windows"
            : /linux/i.test(ua)
              ? "Linux"
              : "Device";
  return `${browser} on ${os}`;
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  const noaccess = (await searchParams).noaccess === "1";
  const sessions = await sql<{ token_hash: string; user_agent: string | null; last_seen_at: Date; created_at: Date }>(
    "SELECT token_hash, user_agent, last_seen_at, created_at FROM admin_sessions WHERE user_id = $1 AND expires_at > now() ORDER BY last_seen_at DESC",
    [me.id]
  ).catch(() => []);
  return (
    <>
      <PageHeader title="My account" subtitle={me.isOwner ? "Owner · full access" : `Staff · ${me.email}`} />
      {noaccess && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">That page is not part of your access. Ask the owner if you need it.</p>
      )}
      <AccountForms
        name={me.name}
        isOwner={me.isOwner}
        perms={me.isOwner ? [] : PERMISSIONS.filter((p) => me.perms.includes(p.key)).map((p) => p.label)}
        sessions={sessions.map((s) => ({
          device: deviceName(s.user_agent || ""),
          lastSeen: s.last_seen_at.toISOString(),
          created: s.created_at.toISOString(),
          current: s.token_hash === me.sessionHash,
        }))}
      />
    </>
  );
}

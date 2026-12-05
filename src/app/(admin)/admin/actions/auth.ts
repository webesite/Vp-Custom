"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, COOKIE_OPTS, login, setupPassword, changePassword } from "@/lib/admin/auth";
import { throttle, clearThrottle } from "@/lib/admin/guard";
import { runAdminAction, fstr } from "@/lib/admin/action";

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
}

export async function loginAction(fd: FormData): Promise<void> {
  const ip = await clientIp();
  let err = "";
  try {
    throttle(ip);
    const token = await login(fstr(fd, "password"));
    clearThrottle(ip);
    (await cookies()).set(SESSION_COOKIE, token, COOKIE_OPTS);
  } catch (e) {
    err = (e as Error).message;
  }
  redirect(err ? `/admin/login?err=${encodeURIComponent(err)}` : "/admin");
}

export async function setupAction(fd: FormData): Promise<void> {
  const ip = await clientIp();
  let err = "";
  try {
    throttle(ip);
    if (fstr(fd, "password") !== fstr(fd, "confirm")) throw new Error("Passwords do not match.");
    const token = await setupPassword(fstr(fd, "code"), fstr(fd, "password"));
    clearThrottle(ip);
    (await cookies()).set(SESSION_COOKIE, token, COOKIE_OPTS);
  } catch (e) {
    err = (e as Error).message;
  }
  redirect(err ? `/admin/login?err=${encodeURIComponent(err)}` : "/admin?ok=Password+set.");
}

export async function logoutAction(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function changePasswordAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/settings", async () => {
    if (fstr(fd, "next") !== fstr(fd, "confirm")) throw new Error("New passwords do not match.");
    const token = await changePassword(fstr(fd, "current"), fstr(fd, "next"));
    (await cookies()).set(SESSION_COOKIE, token, COOKIE_OPTS);
    return "Password changed. Other sessions were signed out.";
  });
}

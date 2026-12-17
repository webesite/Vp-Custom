"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { ADMIN_THEME_CSS } from "../_components/theme";
import { ADMIN_BRAND } from "@/lib/admin/brand";

async function api(body: Record<string, unknown>) {
  const res = await fetch("/api/admin-panel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"loading" | "login" | "setup" | "unconfigured">("loading");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin-panel")
      .then((r) => r.json())
      .then((s) => {
        if (s.authed) router.replace("/admin");
        else if (s.configured === false) setMode("unconfigured");
        else setMode(s.setupNeeded ? "setup" : "login");
      })
      .catch(() => setMode("login"));
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const r =
      mode === "setup"
        ? await api({ action: "setup", code: code.trim(), password })
        : await api({ action: "login", password, email: email.trim() });
    setBusy(false);
    if (r.ok) {
      router.replace("/admin");
      router.refresh();
    } else setError(r.error || "Login failed.");
  }

  const input =
    "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

  return (
    <div className="admin-v2 grid min-h-screen place-items-center bg-[#e9edf2] bg-[radial-gradient(60rem_30rem_at_10%_-10%,#ede9fe,transparent),radial-gradient(50rem_30rem_at_110%_110%,#d1fae5,transparent)] px-4">
      <style>{ADMIN_THEME_CSS}</style>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center justify-center gap-2 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ADMIN_BRAND.logoSrc}
            alt={ADMIN_BRAND.fullName}
            className="h-11 w-auto max-w-[200px] object-contain"
          />
          <h1 className="text-base font-bold text-slate-700">{ADMIN_BRAND.adminTitle}</h1>
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {mode === "loading" ? (
            <div className="flex items-center justify-center py-8 text-slate-500">
              <Loader2 className="animate-spin" size={20} />
            </div>
          ) : mode === "unconfigured" ? (
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              <strong>Admin panel not configured.</strong> Set <code>ADMIN_SESSION_SECRET</code> and <code>ADMIN_SETUP_CODE</code> in{" "}
              <code>.env.local</code>, then restart the server.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Lock size={16} className="text-emerald-700" />
                {mode === "setup" ? "First-time setup" : "Sign in"}
              </div>
              {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}
              {mode === "setup" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Setup code</label>
                  <input type="password" value={code} onChange={(e) => setCode(e.target.value)} required className={input} />
                </div>
              )}
              {mode === "login" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Staff email (leave blank for Owner)</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@vappods.ae" className={input} />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoFocus
                  className={input}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {busy && <Loader2 className="animate-spin" size={16} />}
                {mode === "setup" ? "Set password & sign in" : "Sign in"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

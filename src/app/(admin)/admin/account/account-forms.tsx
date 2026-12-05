"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogOut, Monitor } from "lucide-react";
import { Field, Section, inputCls } from "../_components/kit";
import { changeMyPasswordAction, logoutOtherDevicesAction, saveMyNameAction } from "./actions";

type S = { device: string; lastSeen: string; created: string; current: boolean };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function AccountForms({ name, isOwner, perms, sessions }: { name: string; isOwner: boolean; perms: string[]; sessions: S[] }) {
  const router = useRouter();
  const [n, setN] = useState(name);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ k: string; ok: boolean; text: string } | null>(null);

  async function run(k: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setBusy(k);
    const r = await fn();
    setBusy("");
    setMsg({ k, ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
    if (r.ok) router.refresh();
  }
  const note = (k: string) => msg?.k === k && <p className={`mt-2 text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Section title="Name" desc="Shown in the panel and in the change history.">
        <div className="flex gap-2">
          <input value={n} onChange={(e) => setN(e.target.value)} className={inputCls} />
          <button
            onClick={() => run("name", () => saveMyNameAction(n))}
            disabled={busy === "name" || !n.trim() || n === name}
            className="shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy === "name" ? <Loader2 size={15} className="animate-spin" /> : "Save"}
          </button>
        </div>
        {note("name")}
        {!isOwner && (
          <div className="mt-4">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">You can</p>
            <div className="flex flex-wrap gap-1.5">
              {perms.map((p) => (
                <span key={p} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-800">
                  {p}
                </span>
              ))}
            </div>
          </div>
        )}
      </Section>

      <Section title="Password" desc={isOwner ? "The panel password (owner login)." : "Your own login password."}>
        <div className="space-y-3">
          <Field label="Current password">
            <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" className={inputCls} />
          </Field>
          <Field label="New password" hint="At least 8 characters. Your other devices are logged out.">
            <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={inputCls} />
          </Field>
          <button
            onClick={() =>
              run("pw", async () => {
                const r = await changeMyPasswordAction(cur, next);
                if (r.ok) {
                  setCur("");
                  setNext("");
                }
                return r;
              })
            }
            disabled={busy === "pw" || !cur || next.length < 8}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy === "pw" && <Loader2 size={15} className="animate-spin" />} Change password
          </button>
          {note("pw")}
        </div>
      </Section>

      <Section
        title={`Logged in on (${sessions.length})`}
        desc="Every place where this account is logged in."
        action={
          sessions.length > 1 ? (
            <button onClick={() => run("out", logoutOtherDevicesAction)} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-600 hover:underline">
              {busy === "out" ? <Loader2 size={13} className="animate-spin" /> : <LogOut size={13} />} Log out the others
            </button>
          ) : undefined
        }
      >
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-500">This browser uses the old login (from before accounts). Log out and in once to see your devices here.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
            {sessions.map((s, i) => (
              <li key={i} className="flex items-center gap-2 px-3 py-2.5 text-sm">
                <Monitor size={15} className="shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-700">
                    {s.device}{" "}
                    {s.current && <span className="ml-1 rounded bg-emerald-50 px-1.5 text-[10px] font-semibold text-emerald-700">this device</span>}
                  </span>
                  <span className="block truncate text-xs text-slate-400">
                    active {when(s.lastSeen)} · since {when(s.created)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {note("out")}
      </Section>
    </div>
  );
}

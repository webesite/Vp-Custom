"use client";

import { useState, useTransition } from "react";
import { Loader2, Plug, Plus, Save, Send, Trash2 } from "lucide-react";
import type { EmailEvent, EmailSettings } from "./config";
import { Field, Section, Toggle, inputCls } from "../_components/kit";
import { checkConnectionAction, saveEmailSettingsAction, sendTestAction } from "./actions";

const STAFF_EVENT_LABELS: { key: EmailEvent; label: string }[] = [
  { key: "staff_new_order", label: "New orders" },
  { key: "staff_status_change", label: "Status changes" },
];

const PRESETS: { label: string; host: string; port: number; secure: boolean; hint: string }[] = [
  { label: "Hostinger email", host: "smtp.hostinger.com", port: 465, secure: true, hint: "Use your full Hostinger mailbox address and its password." },
  { label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 465, secure: true, hint: "Needs an App Password (Google account → Security → App passwords)." },
  { label: "Brevo", host: "smtp-relay.brevo.com", port: 587, secure: false, hint: "Use the SMTP login and key from Brevo → SMTP & API. Good for marketing later too." },
];

type Settings = EmailSettings & { hasPassword: boolean };

export function EmailSetup({ initial }: { initial: Settings }) {
  const [s, setS] = useState<Settings>(initial);
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testTo, setTestTo] = useState(initial.staff[0]?.email || "");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");

  const set = (patch: Partial<Settings>) => {
    setMsg(null);
    setS((x) => ({ ...x, ...patch }));
  };
  const setSmtp = (patch: Partial<Settings["smtp"]>) => set({ smtp: { ...s.smtp, ...patch } });

  function run(kind: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setBusy(kind);
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      setBusy("");
    });
  }
  const persist = async () => {
    const r = await saveEmailSettingsAction({ ...s, smtp: { ...s.smtp, pass } });
    if (r.ok && pass) {
      setPass("");
      setS((x) => ({ ...x, hasPassword: true }));
    }
    return r;
  };
  const save = () => run("save", persist);
  const saveThen = (kind: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    run(kind, async () => {
      const r = await persist();
      return r.ok ? fn() : r;
    });

  return (
    <div className="space-y-5">
      <Section title="Sending" desc="Turn order emails on or off for the whole store.">
        <Toggle checked={s.enabled} onChange={(v) => set({ enabled: v })} label={s.enabled ? "On — order emails are sent" : "Off — nothing is sent (everything is still logged)"} />
      </Section>

      <Section title="Mail server (SMTP)" desc="The email account the store sends from. Pick your provider to fill the server details.">
        <div className="mb-4 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setSmtp({ host: p.host, port: p.port, secure: p.secure })}
              title={p.hint}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ${s.smtp.host === p.host ? "bg-violet-600 text-white ring-violet-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {PRESETS.find((p) => p.host === s.smtp.host) && <p className="mb-4 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-700">{PRESETS.find((p) => p.host === s.smtp.host)!.hint}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Server" className="sm:col-span-2">
            <input value={s.smtp.host} onChange={(e) => setSmtp({ host: e.target.value })} placeholder="smtp.hostinger.com" className={inputCls} />
          </Field>
          <Field label="Port">
            <input value={String(s.smtp.port)} onChange={(e) => setSmtp({ port: Number(e.target.value.replace(/\D/g, "")) || 0 })} inputMode="numeric" className={inputCls} />
          </Field>
          <Field label="Username (usually the email address)" className="sm:col-span-2">
            <input value={s.smtp.user} onChange={(e) => setSmtp({ user: e.target.value })} autoComplete="off" className={inputCls} />
          </Field>
          <Field label="Secure (SSL)">
            <div className="pt-2">
              <Toggle checked={s.smtp.secure} onChange={(v) => setSmtp({ secure: v })} label={s.smtp.secure ? "SSL (465)" : "STARTTLS (587)"} />
            </div>
          </Field>
          <Field label="Password" hint={s.hasPassword ? "A password is saved. Leave empty to keep it." : "Not saved yet."} className="sm:col-span-3">
            <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" placeholder={s.hasPassword ? "•••••••• (saved)" : ""} className={inputCls} />
          </Field>
        </div>
        <div className="mt-4">
          <button type="button" disabled={pending} onClick={() => saveThen("check", checkConnectionAction)} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50">
            {busy === "check" ? <Loader2 size={15} className="animate-spin" /> : <Plug size={15} />} Check connection
          </button>
          <span className="ml-2 text-xs text-slate-400">Saves, then checks.</span>
        </div>
      </Section>

      <Section title="Sender" desc="What customers see in their inbox.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="From name">
            <input value={s.fromName} onChange={(e) => set({ fromName: e.target.value })} className={inputCls} />
          </Field>
          <Field label="From email" hint="Must be the mailbox above (or allowed by your provider).">
            <input value={s.fromEmail} onChange={(e) => set({ fromEmail: e.target.value })} placeholder="orders@yourdomain.com" className={inputCls} />
          </Field>
          <Field label="Reply-to email (optional)" hint="Where customer replies go.">
            <input value={s.replyTo} onChange={(e) => set({ replyTo: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Website address" hint="Leave empty to automatically match your live website domain.">
            <input value={s.publicUrl} onChange={(e) => set({ publicUrl: e.target.value })} placeholder="Auto-detected from current domain" className={inputCls} />
          </Field>
        </div>
      </Section>

      <Section title="Staff emails" desc="Who gets order alerts. Add as many people as you need and choose what each one gets.">
        <div className="space-y-2">
          {s.staff.map((p, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3">
              <input value={p.name} onChange={(e) => set({ staff: s.staff.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} placeholder="Name" className={`${inputCls} max-w-[160px]`} />
              <input value={p.email} onChange={(e) => set({ staff: s.staff.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)) })} placeholder="email@example.com" className={`${inputCls} min-w-[220px] flex-1`} />
              <div className="flex flex-wrap gap-1.5">
                {STAFF_EVENT_LABELS.map((ev) => {
                  const on = p.events.includes(ev.key);
                  return (
                    <button
                      key={ev.key}
                      type="button"
                      onClick={() => set({ staff: s.staff.map((x, j) => (j === i ? { ...x, events: on ? x.events.filter((e) => e !== ev.key) : [...x.events, ev.key] } : x)) })}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${on ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-slate-600 ring-slate-200"}`}
                    >
                      {on ? "✓ " : ""}
                      {ev.label}
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => set({ staff: s.staff.filter((_, j) => j !== i) })} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => set({ staff: [...s.staff, { name: "", email: "", events: ["staff_new_order"] }] })} className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 hover:underline">
            <Plus size={15} /> Add staff email
          </button>
        </div>
      </Section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <button type="button" disabled={pending} onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
          {busy === "save" ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
        </button>
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Send a test to…" className="h-9 w-56 rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-violet-400" />
        <button type="button" disabled={pending} onClick={() => saveThen("test", () => sendTestAction("order_received", testTo))} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-50">
          {busy === "test" ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send test
        </button>
        {msg && <span className={`rounded-lg px-3 py-1.5 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Copy, Loader2, Monitor, RotateCcw, Save, Send, Smartphone, Store, Users } from "lucide-react";
import type { EmailEvent, EmailTemplate } from "./config";
import { RichText } from "../_components/rich-text";
import { Toggle, inputCls } from "../_components/kit";
import { previewTemplateAction, resetTemplateAction, saveTemplateAction, sendTestAction } from "./actions";

type Info = Record<EmailEvent, { label: string; who: "customer" | "staff"; when: string }>;

export function EmailTemplates({
  templates,
  info,
  placeholders,
}: {
  templates: Record<EmailEvent, EmailTemplate>;
  info: Info;
  placeholders: { key: string; help: string }[];
}) {
  const keys = Object.keys(info) as EmailEvent[];
  const [active, setActive] = useState<EmailEvent>(keys[0]);
  const [all, setAll] = useState(templates);
  const [draft, setDraft] = useState<EmailTemplate>(templates[keys[0]]);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [testTo, setTestTo] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(all[active]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await previewTemplateAction(active, draft);
      if (r.ok && r.html) setPreview({ subject: r.subject || "", html: r.html });
    }, 450);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [active, draft]);

  function pick(k: EmailEvent) {
    if (dirty && !window.confirm("You have unsaved changes in this template. Leave without saving?")) return;
    setActive(k);
    setDraft(all[k]);
    setMsg(null);
  }
  function run(kind: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) {
    setBusy(kind);
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      setBusy("");
      if (r.ok) after?.();
    });
  }

  const group = (who: "customer" | "staff") => keys.filter((k) => info[k].who === who);

  return (
    <div className="grid grid-cols-1 gap-5 2xl:grid-cols-[260px_1fr]">
      <nav className="space-y-4 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
        {(["customer", "staff"] as const).map((who) => (
          <div key={who}>
            <p className="flex items-center gap-1.5 px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {who === "customer" ? <Store size={12} /> : <Users size={12} />} {who === "customer" ? "To the customer" : "To staff"}
            </p>
            <ul className="flex list-none flex-wrap gap-1 2xl:flex-col">
              {group(who).map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => pick(k)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm ${active === k ? "bg-violet-50 font-semibold text-violet-700 ring-1 ring-violet-200" : "text-slate-700 hover:bg-slate-50"}`}
                  >
                    <span>{info[k].label}</span>
                    <span className={`h-2 w-2 rounded-full ${all[k].enabled ? "bg-emerald-500" : "bg-slate-300"}`} title={all[k].enabled ? "On" : "Off"} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-800">{info[active].label}</h2>
            <p className="text-xs text-slate-500">Sent: {info[active].when}</p>
          </div>
          <Toggle checked={draft.enabled} onChange={(v) => setDraft({ ...draft, enabled: v })} label={draft.enabled ? "On — this email is sent" : "Off — this email is not sent"} />
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Subject</span>
            <input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className={inputCls} />
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Message</span>
            <RichText key={active} value={draft.body} onChange={(html) => setDraft((d) => ({ ...d, body: html }))} minHeight={180} />
            <p className="mt-1.5 text-xs text-slate-400">The order summary, delivery address, total and contact buttons are added automatically under your message.</p>
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Fill-in words (click to copy)</span>
            <div className="flex flex-wrap gap-1.5">
              {placeholders.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  title={p.help}
                  onClick={() => {
                    navigator.clipboard?.writeText(p.key).catch(() => {});
                    setMsg({ ok: true, text: `Copied ${p.key} — paste it into the subject or message.` });
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700 hover:bg-violet-100 hover:text-violet-700"
                >
                  <Copy size={10} /> {p.key}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={pending || !dirty}
              onClick={() => run("save", () => saveTemplateAction(active, draft), () => setAll((a) => ({ ...a, [active]: draft })))}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy === "save" ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("Put this template back to the default text?")) return;
                run("reset", () => resetTemplateAction(active), () => window.location.reload());
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <RotateCcw size={14} /> Default text
            </button>
            <span className="flex-1" />
            <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Test to email…" className="h-9 w-48 rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-violet-400" />
            <button type="button" disabled={pending} onClick={() => run("test", () => sendTestAction(active, testTo, draft))} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-50">
              {busy === "test" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send test
            </button>
          </div>
          {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</p>}
        </section>

        <section className="flex min-h-[640px] flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Preview</span>
            <span className="truncate text-xs text-slate-400">{preview ? `Subject: ${preview.subject}` : "Loading…"}</span>
            <span className="flex-1" />
            <button type="button" onClick={() => setDevice("desktop")} className={`grid h-8 w-8 place-items-center rounded-md ${device === "desktop" ? "bg-violet-100 text-violet-700" : "text-slate-500 hover:bg-slate-100"}`} aria-label="Desktop">
              <Monitor size={15} />
            </button>
            <button type="button" onClick={() => setDevice("phone")} className={`grid h-8 w-8 place-items-center rounded-md ${device === "phone" ? "bg-violet-100 text-violet-700" : "text-slate-500 hover:bg-slate-100"}`} aria-label="Phone">
              <Smartphone size={15} />
            </button>
          </div>
          <div className="flex flex-1 justify-center bg-slate-100 p-3">
            {preview ? (
              <iframe title="Email preview" srcDoc={preview.html} sandbox="allow-same-origin" className={`h-full min-h-[600px] rounded-lg border border-slate-200 bg-white ${device === "phone" ? "w-[380px]" : "w-full"}`} />
            ) : (
              <p className="self-center text-sm text-slate-400">
                <Loader2 size={16} className="mr-2 inline animate-spin" />
                Building preview…
              </p>
            )}
          </div>
          <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">The preview uses your latest real order.</p>
        </section>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, FolderOpen, ImagePlus, Link2, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { imageUrl } from "@/lib/theme/settings";
import { MediaPickerModal } from "./media-picker-modal";

/* ------------------------------------------------------------------ */
/*  Form kit for the new admin panel (client side). Every page uses    */
/*  these so they look and behave the same.                            */
/* ------------------------------------------------------------------ */

export async function api(body: Record<string, unknown>): Promise<any> {
  const res = await fetch("/api/admin-panel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  try {
    return await res.json();
  } catch {
    return { ok: false, error: `HTTP ${res.status}` };
  }
}

/** Runs one of the panel's save actions ("hero.save", "menu.save", …). */
export function saveAction(saveAction: string, payload: Record<string, unknown>) {
  return api({ action: "save", saveAction, payload });
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image is larger than 10 MB.");
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin-panel/upload", { method: "POST", body: form });
  const j = await res.json();
  if (!j.ok) throw new Error(j.error || "Upload failed");
  return j.resourceUrl as string;
}

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </div>
  );
}

export function Section({ title, desc, action, children }: { title: string; desc?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="vm-sechead flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>
          {desc && <p className="mt-0.5 text-xs text-slate-400">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm text-slate-700" aria-pressed={checked}>
      <span className={`relative h-5 w-9 rounded-full transition ${checked ? "bg-emerald-600" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

/** Image picker: upload from the computer or paste a link; value is the image URL. */
export function ImageInput({ value, onChange, small }: { value: string; onChange: (url: string) => void; small?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  const [link, setLink] = useState("");
  async function pick(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setErr("");
    setBusy(true);
    try {
      onChange(await uploadImage(f));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }
  const box = small ? "h-16 w-16" : "h-28 w-28";
  return (
    <div>
      <div className="flex items-start gap-3">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files);
          }}
          className={`${box} relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50`}
        >
          {busy ? (
            <Loader2 size={18} className="animate-spin text-slate-400" />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(value)} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={20} className="text-slate-300" />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
            <Upload size={13} /> Upload
          </button>
          <button type="button" onClick={() => setLibOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50">
            <FolderOpen size={13} /> Library
          </button>
          <button type="button" onClick={() => setLinkOpen((o) => !o)} className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
            <Link2 size={13} /> Link
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50">
              <X size={13} /> Remove
            </button>
          )}
        </div>
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files)} />
      </div>
      {linkOpen && (
        <div className="mt-2 flex gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="/media/… or https://…" className={inputCls} />
          <button
            type="button"
            onClick={() => {
              onChange(link.trim());
              setLink("");
              setLinkOpen(false);
            }}
            className="rounded-lg bg-slate-900 px-3 text-sm font-medium text-white"
          >
            Use
          </button>
        </div>
      )}
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
      <MediaPickerModal open={libOpen} onClose={() => setLibOpen(false)} onSelect={(item) => onChange(item.url)} />
    </div>
  );
}

/* ---------------- generic list-of-objects editor ---------------- */

export type FieldDef =
  | { key: string; label: string; type?: "text" | "textarea" | "number" | "image" | "color"; placeholder?: string; wide?: boolean }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[]; wide?: boolean }
  | { key: string; label: string; type: "toggle"; wide?: boolean };

export function FieldInput({ def, value, onChange }: { def: FieldDef; value: any; onChange: (v: any) => void }) {
  const t = def.type || "text";
  if (t === "textarea") return <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={(def as any).placeholder} className={inputCls} />;
  if (t === "number") return <input inputMode="decimal" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={(def as any).placeholder} className={inputCls} />;
  if (t === "image") return <ImageInput value={value || ""} onChange={onChange} small />;
  if (t === "toggle") return <Toggle checked={!!value} onChange={onChange} />;
  if (t === "color")
    return (
      <div className="flex gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || "") ? value : "#10b981"} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-slate-200" />
        <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      </div>
    );
  if (t === "select")
    return (
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">—</option>
        {(def as any).options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  return <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={(def as any).placeholder} className={inputCls} />;
}

export function ListEditor<T extends Record<string, any>>({
  items,
  onChange,
  fields,
  addLabel = "Add",
  newItem,
  itemLabel,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  fields: FieldDef[];
  addLabel?: string;
  newItem: () => T;
  itemLabel?: (item: T, i: number) => string;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-lg border border-slate-200 p-3">
          <div className="mb-2 flex items-center gap-1">
            <span className="flex-1 truncate text-xs font-semibold text-slate-500">{itemLabel ? itemLabel(it, i) : `#${i + 1}`}</span>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up"><ArrowUp size={14} /></button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down"><ArrowDown size={14} /></button>
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove"><Trash2 size={14} /></button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <Field key={f.key} label={f.label} className={f.wide || f.type === "textarea" || f.type === "image" ? "sm:col-span-2" : ""}>
                <FieldInput def={f} value={it[f.key]} onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
              </Field>
            ))}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, newItem()])} className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
        <Plus size={15} /> {addLabel}
      </button>
    </div>
  );
}

/** Chips editor for a list of strings. */
export function StringList({ values, onChange, placeholder = "Type and press Enter" }: { values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 p-2">
      {values.map((v, i) => (
        <span key={`${v}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1.5 text-xs text-slate-700">
          {v}
          <button type="button" onClick={() => onChange(values.filter((_, j) => j !== i))} className="rounded-full p-0.5 hover:bg-slate-200" aria-label={`Remove ${v}`}><X size={12} /></button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && draft.trim()) {
            e.preventDefault();
            onChange([...values, draft.trim()]);
            setDraft("");
          }
        }}
        placeholder={placeholder}
        className="min-w-[160px] flex-1 px-2 py-1 text-sm outline-none"
      />
    </div>
  );
}

/* ---------------- save handling ---------------- */

/** Tracks unsaved changes of any serialisable value and warns before leaving. */
export function useDirty(value: unknown) {
  const current = JSON.stringify(value);
  const [initial, setInitial] = useState(current);
  const dirty = current !== initial;
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return { dirty, reset: () => setInitial(current) };
}

/** Sticky bottom bar with the Save button; Ctrl/Cmd+S also saves. */
export function SaveBar({ dirty, saving, onSave, message }: { dirty: boolean; saving: boolean; onSave: () => void; message?: { ok: boolean; text: string } | null }) {
  const cb = useRef(onSave);
  useEffect(() => {
    cb.current = onSave;
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        cb.current();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <div className="sticky bottom-3 z-10 mt-6 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
      {message ? (
        <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-rose-600"}`}>{message.text}</span>
      ) : (
        <span className={`text-sm ${dirty ? "font-medium text-amber-600" : "text-slate-400"}`}>{dirty ? "Unsaved changes" : "All changes saved"}</span>
      )}
      <div className="flex-1" />
      <button onClick={onSave} disabled={saving || !dirty} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save
      </button>
    </div>
  );
}

/** Save helper: runs fn, shows the result, refreshes server data on success. */
export function useSaver() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(fn: () => Promise<any>, after?: () => void) {
    setSaving(true);
    setMessage(null);
    try {
      const r = await fn();
      if (r && r.ok === false) throw new Error(r.error || "Save failed.");
      setMessage({ ok: true, text: r?.message || "Saved." });
      after?.();
      router.refresh();
      setTimeout(() => setMessage(null), 4000);
      return true;
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Save failed." });
      return false;
    } finally {
      setSaving(false);
    }
  }
  return { saving, message, run, setMessage };
}

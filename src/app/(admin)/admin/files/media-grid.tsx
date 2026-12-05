"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Crop, Loader2, Package, Trash2, Type, Upload, Wand2 } from "lucide-react";
import { uploadImage } from "../_components/kit";
import { autoAltTexts, deleteFileAction, registerMedia, replaceMediaAction, saveAltTexts } from "./actions";
import { CropDialog } from "./crop-dialog";

type F = {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  kb: number | null;
  date: string;
  product: { title: string; numericId: string } | null;
};

const COMMON: [number, number][] = [[1, 1], [4, 3], [3, 4], [16, 9], [9, 16], [3, 2], [2, 3], [4, 5], [5, 4], [21, 9], [2, 1]];
function ratioOf(w: number | null, h: number | null): string {
  if (!w || !h) return "";
  const r = w / h;
  const hit = COMMON.find(([a, b]) => Math.abs(r - a / b) / (a / b) < 0.02);
  return hit ? `${hit[0]}:${hit[1]}` : `${r.toFixed(2)}:1`;
}
function kbTone(kb: number | null): string {
  if (kb == null) return "bg-slate-100 text-slate-500";
  if (kb > 500) return "bg-rose-100 text-rose-700";
  if (kb > 200) return "bg-amber-100 text-amber-800";
  return "bg-emerald-50 text-emerald-700";
}

export function MediaGrid({ files, missingCount }: { files: F[]; missingCount: number }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [alts, setAlts] = useState<Record<string, string>>(() => Object.fromEntries(files.map((f) => [f.id, f.alt])));
  const [saved, setSaved] = useState<Record<string, string>>(() => Object.fromEntries(files.map((f) => [f.id, f.alt])));
  const [sel, setSel] = useState<string[]>([]);
  const [bulkAlt, setBulkAlt] = useState("");
  const [crop, setCrop] = useState<F | null>(null);

  async function cropDone(file: File, replace: boolean) {
    const url = await uploadImage(file);
    if (replace && crop) {
      const r = await replaceMediaAction(crop.id, url);
      if (!r.ok) throw new Error(r.error || "Could not replace.");
      say(true, r.message || "Replaced.");
    } else {
      const r = await registerMedia([url]);
      if (!r.ok) throw new Error(r.error || "Could not save.");
      say(true, "Cropped copy added to the library.");
    }
    setCrop(null);
    router.refresh();
  }

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const say = (ok: boolean, text: string) => setMsg({ ok, text });

  async function upload(list: FileList | null) {
    const fs = Array.from(list || []).filter((f) => f.type.startsWith("image/"));
    if (!fs.length) return;
    setBusy("upload");
    setMsg(null);
    const urls: string[] = [];
    for (const f of fs) {
      try {
        urls.push(await uploadImage(f));
      } catch (e) {
        say(false, e instanceof Error ? e.message : "Upload failed");
      }
    }
    const r = await registerMedia(urls);
    setBusy(null);
    if (r.ok) {
      say(true, `${r.count} image(s) added — made small for fast loading.`);
      router.refresh();
    } else say(false, r.error || "Failed.");
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this image from the library?")) return;
    setBusy(id);
    const r = await deleteFileAction(id);
    setBusy(null);
    if (r.ok) router.refresh();
    else say(false, r.error || "Delete failed.");
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  async function saveOne(id: string) {
    const alt = (alts[id] ?? "").trim();
    if (alt === (saved[id] ?? "")) return;
    setBusy(`alt:${id}`);
    const r = await saveAltTexts([{ id, alt }]);
    setBusy(null);
    if (r.ok) setSaved((s) => ({ ...s, [id]: alt }));
    else say(false, r.error || "Could not save.");
  }

  async function applyBulk() {
    const alt = bulkAlt.trim();
    if (!sel.length || !alt) return;
    setBusy("bulk");
    const r = await saveAltTexts(sel.map((id) => ({ id, alt })));
    setBusy(null);
    say(r.ok, (r.ok ? r.message : r.error) || "");
    if (r.ok) {
      setAlts((a) => ({ ...a, ...Object.fromEntries(sel.map((id) => [id, alt])) }));
      setSaved((a) => ({ ...a, ...Object.fromEntries(sel.map((id) => [id, alt])) }));
      setSel([]);
      setBulkAlt("");
    }
  }

  async function autoFill(selectedOnly: boolean) {
    setBusy("auto");
    const r = await autoAltTexts(selectedOnly ? { ids: sel, overwrite: true } : {});
    setBusy(null);
    say(r.ok, (r.ok ? r.message : r.error) || "");
    if (r.ok) {
      setSel([]);
      router.refresh();
    }
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload(e.dataTransfer.files);
        }}
        className={`mb-4 flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition ${drag ? "border-emerald-400 bg-emerald-50" : "border-slate-300 bg-white"}`}
      >
        <p className="text-sm text-slate-500">Drop images here, or</p>
        <button onClick={() => ref.current?.click()} disabled={busy === "upload"} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy === "upload" ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Upload images
        </button>
        <p className="text-[11px] text-slate-400">Every image is resized and saved as WebP, at most about 130 KB, so pages load fast.</p>
        <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>

      {/* Alt text tools */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 accent-violet-600"
            checked={files.length > 0 && sel.length === files.length}
            onChange={(e) => setSel(e.target.checked ? files.map((f) => f.id) : [])}
          />
          {sel.length ? `${sel.length} selected` : "Select all"}
        </label>
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <div className="flex min-w-[240px] flex-1 items-center gap-2">
          <Type size={15} className="text-slate-400" />
          <input
            value={bulkAlt}
            onChange={(e) => setBulkAlt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyBulk()}
            disabled={!sel.length}
            placeholder={sel.length ? "Alt text for all selected images…" : "Tick images to give them the same alt text"}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-violet-400 disabled:bg-slate-50"
          />
          <button type="button" onClick={applyBulk} disabled={!sel.length || !bulkAlt.trim() || busy === "bulk"} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
            {busy === "bulk" ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Apply
          </button>
        </div>
        <button
          type="button"
          onClick={() => autoFill(sel.length > 0)}
          disabled={busy === "auto" || (!sel.length && missingCount === 0)}
          title="Product photos get the product name; other images get words from the file name."
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-40"
        >
          {busy === "auto" ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
          {sel.length ? `Auto alt for ${sel.length} selected` : `Auto alt for all without alt (${missingCount})`}
        </button>
      </div>
      {msg && <p className={`mb-3 rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {files.map((f) => {
          const on = sel.includes(f.id);
          const dirty = (alts[f.id] ?? "") !== (saved[f.id] ?? "");
          const empty = !(saved[f.id] ?? "").trim();
          return (
            <div key={f.id} className={`group relative overflow-hidden rounded-xl border bg-white ${on ? "border-violet-500 ring-2 ring-violet-200" : "border-slate-200"}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(f.id)} className="absolute left-2 top-2 z-10 h-4 w-4 accent-violet-600" aria-label="Select image" />
              <button onClick={() => copy(f.url)} className="block w-full bg-slate-50" title="Copy link">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={saved[f.id] || ""} loading="lazy" className="aspect-square w-full object-contain" />
              </button>
              {copied === f.url && (
                <span className="absolute inset-x-0 top-0 flex items-center justify-center gap-1 bg-emerald-600 py-1 text-xs font-semibold text-white">
                  <Check size={12} /> Link copied
                </span>
              )}
              <div className="flex flex-col gap-1 p-2">
                <div className="relative">
                  <input
                    value={alts[f.id] ?? ""}
                    onChange={(e) => setAlts((a) => ({ ...a, [f.id]: e.target.value }))}
                    onBlur={() => saveOne(f.id)}
                    onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
                    placeholder="Alt text…"
                    className={`w-full rounded-md border px-2 py-1 pr-6 text-[12px] outline-none focus:border-violet-400 ${empty && !dirty ? "border-amber-300 bg-amber-50/50" : "border-slate-200"}`}
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2">
                    {busy === `alt:${f.id}` ? <Loader2 size={11} className="animate-spin text-slate-400" /> : !dirty && !empty ? <Check size={11} className="text-emerald-500" /> : null}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-[10.5px]">
                  <span className={`rounded px-1.5 py-0.5 font-semibold ${kbTone(f.kb)}`} title="File size">{f.kb != null ? `${f.kb} KB` : "? KB"}</span>
                  {f.width && f.height ? <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600" title="Width × height (pixels)">{f.width}×{f.height}</span> : null}
                  {ratioOf(f.width, f.height) && <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700" title="Shape (width : height)">{ratioOf(f.width, f.height)}</span>}
                </div>
                <p className="truncate text-[10.5px] text-slate-400" title={`Added ${new Date(f.date).toLocaleString("en-GB", { timeZone: "Asia/Dubai" })}`}>
                  Added {new Date(f.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dubai" })}
                </p>
                {f.product && (
                  <Link href={`/admin/products/${f.product.numericId}`} className="flex items-center gap-1 truncate text-[10.5px] font-medium text-emerald-700 hover:underline" title={f.product.title}>
                    <Package size={11} className="shrink-0" /> <span className="truncate">{f.product.title}</span>
                  </Link>
                )}
                <div className="flex items-center gap-1">
                  <button onClick={() => copy(f.url)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Copy link" aria-label="Copy link"><Copy size={13} /></button>
                  <button onClick={() => setCrop(f)} className="rounded p-1 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700" title="Crop" aria-label="Crop"><Crop size={13} /></button>
                  <span className="flex-1" />
                  <button onClick={() => remove(f.id)} disabled={busy === f.id} className="rounded p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove from library">
                    {busy === f.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {crop && <CropDialog url={crop.url} onClose={() => setCrop(null)} onDone={cropDone} />}
    </div>
  );
}

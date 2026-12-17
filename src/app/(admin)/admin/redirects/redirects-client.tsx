"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { inputCls } from "../_components/kit";
import { addRedirectAction, removeRedirectAction } from "./actions";

export function RedirectsClient({ list }: { list: { id: string; path: string; target: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [path, setPath] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const shown = q ? list.filter((r) => (r.path + " " + r.target).toLowerCase().includes(q.toLowerCase())) : list;

  async function add() {
    const p = path.trim();
    const t = target.trim();
    if (!p.startsWith("/")) {
      setMsg({ ok: false, text: "Old path must start with / (e.g. /products/old-name)." });
      return;
    }
    if (p === t) {
      setMsg({ ok: false, text: "Old path and new path cannot be identical." });
      return;
    }
    if (list.some((r) => r.path.toLowerCase() === p.toLowerCase())) {
      setMsg({ ok: false, text: `A redirect from "${p}" already exists.` });
      return;
    }
    setBusy("add");
    const r = await addRedirectAction(p, t);
    setBusy(null);
    setMsg({ ok: r.ok, text: r.ok ? "Redirect added." : r.error || "Failed." });
    if (r.ok) {
      setPath("");
      setTarget("");
      router.refresh();
    }
  }
  async function remove(id: string, fromPath: string) {
    if (!window.confirm(`Delete redirect "${fromPath}"? Customers visiting that old URL will see a 404.`)) return;
    setBusy(id);
    const r = await removeRedirectAction(id);
    setBusy(null);
    if (r.ok) router.refresh();
    else setMsg({ ok: false, text: r.error || "Delete failed." });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <input value={path} onChange={(e) => setPath(e.target.value)} placeholder="Old path, e.g. /products/old-name" className={`${inputCls} min-w-[220px] flex-1`} />
          <ArrowRight size={16} className="text-slate-400" />
          <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="New path or full URL" className={`${inputCls} min-w-[220px] flex-1`} />
          <button onClick={add} disabled={!path || !target || busy === "add"} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy === "add" ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Add
          </button>
        </div>
        {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>}
      </section>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="relative border-b border-slate-100 p-3">
          <Search size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${list.length} redirects`} className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white" />
        </div>
        <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
          {shown.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-700">{r.path}</span>
              <ArrowRight size={14} className="shrink-0 text-slate-300" />
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-emerald-700">{r.target}</span>
              <button onClick={() => remove(r.id, r.path)} disabled={busy === r.id} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${r.path}`}>
                {busy === r.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              </button>
            </li>
          ))}
          {!shown.length && <li className="px-5 py-8 text-center text-slate-400">No redirects.</li>}
        </ul>
      </section>
    </div>
  );
}

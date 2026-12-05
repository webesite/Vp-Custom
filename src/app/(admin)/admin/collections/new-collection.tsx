"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { inputCls } from "../_components/kit";
import { createCollectionAction } from "./actions";

export function NewCollectionButton({ startOpen = false }: { startOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function create() {
    setBusy(true);
    setErr("");
    const r = await createCollectionAction(title.trim());
    setBusy(false);
    if (!r.ok) return setErr(r.error || "Could not create.");
    router.push(`/admin/collections/${String(r.id).split("/").pop()}`);
  }
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">
        <Plus size={16} /> Create
      </button>
    );
  return (
    <div className="flex items-center gap-2">
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && title.trim() && create()} placeholder="Collection name" className={`${inputCls} w-56`} />
      <button onClick={create} disabled={!title.trim() || busy} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy && <Loader2 size={15} className="animate-spin" />} Create
      </button>
      <button onClick={() => setOpen(false)} className="px-2 text-sm text-slate-500">Cancel</button>
      {err && <span className="text-sm text-rose-600">{err}</span>}
    </div>
  );
}

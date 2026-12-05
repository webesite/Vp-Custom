"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Card } from "../../_components/ui";
import { deleteCustomerAction, saveCustomerNoteAction } from "../actions";

export function CustomerDetailClient({ id, initialNote, initialTags }: { id: string; initialNote: string; initialTags: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState(initialNote);
  const [tags, setTags] = useState(initialTags);
  const [msg, setMsg] = useState("");

  return (
    <div className="space-y-4">
      <Card title="Notes & tags">
        <div className="space-y-3 p-5 text-sm">
          {msg && <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">{msg}</p>}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Internal note…" className="w-full rounded-xl border border-slate-200 p-2.5" />
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="vip, wholesale (comma-separated)" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <button
            disabled={pending}
            onClick={() => start(async () => { const r = await saveCustomerNoteAction(id, note, tags); setMsg(r.ok ? "Saved." : r.error || "Failed"); router.refresh(); })}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </Card>
      <button
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this customer?")) return;
          start(async () => { const r = await deleteCustomerAction(id); if (r.ok) router.replace("/admin/customers"); else setMsg(r.error || "Failed"); });
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
      >
        <Trash2 size={14} /> Delete customer
      </button>
    </div>
  );
}

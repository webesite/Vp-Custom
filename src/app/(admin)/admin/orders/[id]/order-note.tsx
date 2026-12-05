"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateOrderNoteAction } from "../actions";

/** Internal note on an order (only admins see it). */
export function OrderNote({ orderId, initial }: { orderId: string; initial: string }) {
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = note !== saved;

  function save() {
    start(async () => {
      const r = await updateOrderNoteAction(orderId, note);
      if (r.ok) {
        setSaved(note);
        setMsg({ ok: true, text: "Saved." });
      } else setMsg({ ok: false, text: r.error || "Could not save." });
    });
  }

  return (
    <div className="space-y-2 px-5 py-4">
      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setMsg(null);
        }}
        rows={3}
        maxLength={2000}
        placeholder="e.g. Called at 3 pm, deliver after 6 pm. Only you see this."
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      <div className="flex items-center gap-3">
        <button
          onClick={save}
          disabled={!dirty || pending}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {pending && <Loader2 size={14} className="animate-spin" />} Save note
        </button>
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, Section, inputCls, useDirty, useSaver } from "../../_components/kit";
import { saveCustomerNoteAction } from "../actions";

export function CustomerNotes({ id, note, tags }: { id: string; note: string; tags: string }) {
  const [v, setV] = useState({ note, tags });
  const { dirty, reset } = useDirty(v);
  const { saving, message, run } = useSaver();
  return (
    <Section title="Notes & tags" desc="Only you see these.">
      <div className="space-y-3">
        <Field label="Note"><textarea rows={4} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} className={inputCls} /></Field>
        <Field label="Tags" hint="Comma separated, e.g. VIP, wholesale"><input value={v.tags} onChange={(e) => setV({ ...v, tags: e.target.value })} className={inputCls} /></Field>
        <div className="flex items-center gap-3">
          <button
            disabled={!dirty || saving}
            onClick={() => run(() => saveCustomerNoteAction(id, v.note, v.tags), reset)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={15} className="animate-spin" />} Save
          </button>
          {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-rose-600"}`}>{message.text}</span>}
        </div>
      </div>
    </Section>
  );
}

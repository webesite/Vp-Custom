"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ImageOff, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Field, FieldInput, type FieldDef } from "../_components/kit";
import { deleteContentItemAction, saveContentItemAction } from "./actions";
import type { ContentMetaobjectType } from "./lib";

export type ContentValue = string | number | boolean;
export type ContentValues = Record<string, ContentValue>;

export interface ContentItem {
  id: string;
  values: ContentValues;
}

export interface ContentConfig {
  kind: ContentMetaobjectType;
  canDelete?: boolean;
  fields: FieldDef[];
  title: (v: ContentValues) => string;
  subtitle?: (v: ContentValues) => string;
  image?: (v: ContentValues) => string;
  blank: () => ContentValues;
  positionKey?: string;
  toPayload?: (v: ContentValues, original?: ContentValues) => Record<string, unknown>;
  groupBy?: (v: ContentValues) => string;
  addLabel?: string;
  emptyText?: string;
}

export function ContentManager({ items, config }: { items: ContentItem[]; config: ContentConfig }) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ id?: string; values: ContentValues; original?: ContentValues } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  const sorted = useMemo(() => {
    const pk = config.positionKey;
    return pk ? [...items].sort((a, b) => (Number(a.values[pk]) || 0) - (Number(b.values[pk]) || 0)) : items;
  }, [items, config.positionKey]);

  const groups = useMemo(() => {
    if (!config.groupBy) return [["", sorted]] as [string, ContentItem[]][];
    const m = new Map<string, ContentItem[]>();
    for (const it of sorted) {
      const g = config.groupBy(it.values) || "—";
      m.set(g, [...(m.get(g) || []), it]);
    }
    return [...m.entries()];
  }, [sorted, config]);

  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4000);
  };

  async function save() {
    if (!editing) return;
    setBusy("save");
    const payload = config.toPayload ? config.toPayload(editing.values, editing.original) : editing.values;
    const r = await saveContentItemAction(config.kind, { ...payload, ...(editing.id ? { id: editing.id } : {}) });
    setBusy(null);
    if (!r.ok) return flash(false, r.error || "Save failed.");
    setEditing(null);
    flash(true, r.message || "Saved.");
    router.refresh();
  }

  async function remove() {
    if (!editing?.id || config.canDelete === false) return;
    setBusy("delete");
    const r = await deleteContentItemAction(config.kind, editing.id);
    setBusy(null);
    setConfirmDel(false);
    if (!r.ok) return flash(false, r.error || "Delete failed.");
    setEditing(null);
    flash(true, "Deleted.");
    router.refresh();
  }

  async function move(list: ContentItem[], i: number, d: number) {
    const pk = config.positionKey;
    if (!pk) return;
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    setBusy(`move:${list[i].id}`);
    const order = [...list];
    [order[i], order[j]] = [order[j], order[i]];
    for (let k = 0; k < order.length; k++) {
      const it = order[k];
      if (Number(it.values[pk]) === k + 1) continue;
      const v: ContentValues = { ...it.values, [pk]: k + 1 };
      const payload = config.toPayload ? config.toPayload(v, it.values) : v;
      const r = await saveContentItemAction(config.kind, { ...payload, id: it.id });
      if (!r.ok) {
        setBusy(null);
        return flash(false, r.error || "Could not reorder.");
      }
    }
    setBusy(null);
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</span>}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => {
            const blank = config.blank();
            if (config.positionKey) {
              blank[config.positionKey] = (items.length ? Math.max(...items.map((x) => Number(x.values[config.positionKey!]) || 0)) : 0) + 1;
            }
            setEditing({ values: blank });
            setConfirmDel(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus size={16} /> {config.addLabel || "Add"}
        </button>
      </div>

      {items.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center text-sm text-slate-400">
          {config.emptyText || "Nothing here yet."}
        </p>
      )}

      {groups.map(([group, list]) => (
        <div key={group} className="mb-6">
          {group && <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{group}</h3>}
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {list.map((it, i) => {
              const img = config.image?.(it.values);
              return (
                <li key={it.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                  {config.image &&
                    (img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-300">
                        <ImageOff size={16} />
                      </span>
                    ))}
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDel(false);
                      setEditing({ id: it.id, values: { ...it.values }, original: it.values });
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-slate-800">{config.title(it.values) || "(untitled)"}</p>
                    {config.subtitle && <p className="truncate text-xs text-slate-400">{config.subtitle(it.values)}</p>}
                  </button>
                  {config.positionKey && (
                    <div className="flex">
                      <button
                        type="button"
                        disabled={!!busy || i === 0}
                        onClick={() => move(list, i, -1)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        disabled={!!busy || i === list.length - 1}
                        onClick={() => move(list, i, 1)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
                  )}
                  {busy === `move:${it.id}` ? (
                    <Loader2 size={16} className="animate-spin text-slate-400" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDel(false);
                        setEditing({ id: it.id, values: { ...it.values }, original: it.values });
                      }}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {editing && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => !busy && setEditing(null)} />
          <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="flex-1 text-base font-semibold text-slate-900">{editing.id ? "Edit" : config.addLabel || "Add"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {config.fields.map((f) => (
                <Field key={f.key} label={f.label}>
                  <FieldInput
                    def={f}
                    value={editing.values[f.key]}
                    onChange={(v: ContentValue) => setEditing((e) => (e ? { ...e, values: { ...e.values, [f.key]: v } } : e))}
                  />
                </Field>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3">
              {editing.id && config.canDelete !== false &&
                (confirmDel ? (
                  <>
                    <button
                      type="button"
                      onClick={remove}
                      disabled={!!busy}
                      className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                    >
                      {busy === "delete" ? "Deleting…" : "Yes, delete"}
                    </button>
                    <button type="button" onClick={() => setConfirmDel(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
                      Keep
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDel(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={15} /> Delete
                  </button>
                ))}
              <div className="flex-1" />
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busy === "save" && <Loader2 size={15} className="animate-spin" />} Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

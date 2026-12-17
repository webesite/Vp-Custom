"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCheck, Eye, EyeOff, ImageOff, Loader2, Pencil, Trash2, X, XCircle } from "lucide-react";
import { bulkDeleteCollectionsAction, bulkSetCollectionPublishedAction, deleteCollectionAction } from "./actions";

export interface CollectionRow {
  index: number;
  id: string;
  numericId: string;
  title: string;
  handle: string;
  published: boolean;
  updatedAt: string;
  image: string;
  smart: boolean;
  products: number;
  live: number;
  sold: number;
  inMenu: boolean;
}

export function CollectionRows({ rows }: { rows: CollectionRow[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const allOn = rows.length > 0 && rows.every((r) => sel.has(r.id));

  function toggle(id: string) {
    setConfirmBulkDelete(false);
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function bulkStatus(ids: string[], published: boolean, clearSel = true) {
    setConfirmBulkDelete(false);
    start(async () => {
      const res = await bulkSetCollectionPublishedAction(ids, published);
      setMsg({ ok: res.ok, text: res.ok ? res.message : res.error });
      if (res.ok) {
        if (clearSel) setSel(new Set());
        router.refresh();
      }
    });
  }

  function bulkDelete() {
    const ids = [...sel];
    start(async () => {
      const res = await bulkDeleteCollectionsAction(ids);
      setConfirmBulkDelete(false);
      setMsg({ ok: res.ok, text: res.ok ? res.message : res.error });
      if (res.ok) {
        setSel(new Set());
        router.refresh();
      }
    });
  }

  function remove(r: CollectionRow) {
    start(async () => {
      const res = await deleteCollectionAction(r.id);
      setConfirmId(null);
      setMsg({ ok: res.ok, text: res.ok ? `“${r.title}” deleted.` : res.error || "Could not delete." });
      if (res.ok) router.refresh();
    });
  }

  if (!rows.length) return <p className="px-5 py-14 text-center text-sm text-slate-400">Sorry! No categories match these filters.</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input
            type="checkbox"
            checked={allOn}
            onChange={() => {
              setConfirmBulkDelete(false);
              setSel(allOn ? new Set() : new Set(rows.map((r) => r.id)));
            }}
            className="h-4 w-4 rounded border-slate-300 accent-violet-600"
          />
          Select all
        </label>
        {sel.size > 0 && (
          <>
            <span className="ml-2 rounded-md bg-violet-50 px-2 py-0.5 font-semibold text-violet-700">{sel.size} selected</span>
            <button disabled={pending} onClick={() => bulkStatus([...sel], true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50">
              <Eye size={14} /> Publish
            </button>
            <button disabled={pending} onClick={() => bulkStatus([...sel], false)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50">
              <EyeOff size={14} /> Draft
            </button>
            {confirmBulkDelete ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                Delete {sel.size}?
                <button disabled={pending} onClick={() => setConfirmBulkDelete(false)} className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-white">No</button>
                <button disabled={pending} onClick={bulkDelete} className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50">Yes</button>
              </span>
            ) : (
              <button disabled={pending} onClick={() => setConfirmBulkDelete(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-50">
                <Trash2 size={14} /> Delete
              </button>
            )}
            <button onClick={() => { setConfirmBulkDelete(false); setSel(new Set()); }} className="px-2 text-slate-500 hover:text-slate-800">Clear</button>
          </>
        )}
        {pending && <Loader2 size={16} className="animate-spin text-slate-400" />}
        {msg && (
          <span className={`ml-auto inline-flex items-center gap-2 rounded-lg px-3 py-1.5 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
            {msg.text}
            <button onClick={() => setMsg(null)} aria-label="Dismiss"><X size={14} /></button>
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="w-10 px-5 py-3.5">
                <input
                  type="checkbox"
                  checked={allOn}
                  aria-label="Select all categories on this page"
                  onChange={() => {
                    setConfirmBulkDelete(false);
                    setSel(allOn ? new Set() : new Set(rows.map((r) => r.id)));
                  }}
                  className="h-4 w-4 rounded border-slate-300 accent-violet-600"
                />
              </th>
              <th className="px-3 py-3.5">#</th>
              <th className="px-3 py-3.5">Name</th>
              <th className="px-3 py-3.5">Type</th>
              <th className="px-3 py-3.5 text-center">Products</th>
              <th className="px-3 py-3.5 text-center">Sold</th>
              <th className="px-3 py-3.5 text-center">In menu</th>
              <th className="px-3 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Options</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => (
              <tr key={c.id} className={`hover:bg-slate-50 ${sel.has(c.id) ? "bg-violet-50/40" : ""}`}>
                <td className="px-5 py-3">
                  <input
                    type="checkbox"
                    checked={sel.has(c.id)}
                    aria-label={`Select ${c.title}`}
                    onChange={() => toggle(c.id)}
                    className="h-4 w-4 rounded border-slate-300 accent-violet-600"
                  />
                </td>
                <td className="px-3 py-3 text-slate-500">{c.index}</td>
                <td className="px-3 py-3">
                  <Link href={`/admin/collections/${c.numericId}`} className="flex items-center gap-3">
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.image} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-white object-cover p-0.5" />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400"><ImageOff size={16} /></span>
                    )}
                    <span className="min-w-0">
                      <span className="block max-w-[260px] truncate font-medium text-slate-800 hover:text-violet-700">{c.title}</span>
                      <span className="block max-w-[260px] truncate text-xs text-slate-400">/collections/{c.handle}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${c.smart ? "bg-violet-50 text-violet-600" : "bg-sky-50 text-sky-600"}`}>
                    {c.smart ? "Automatic" : "Manual"}
                  </span>
                </td>
                <td className="px-3 py-3 text-center text-slate-700">
                  {c.products}
                  {c.live !== c.products && <span className="block text-[11px] text-slate-400">{c.live} live</span>}
                </td>
                <td className="px-3 py-3 text-center font-semibold text-sky-500">{c.sold}</td>
                <td className="px-3 py-3 text-center">
                  {c.inMenu ? <CheckCheck size={17} className="mx-auto text-emerald-500" /> : <XCircle size={16} className="mx-auto text-rose-400" />}
                </td>
                <td className="px-3 py-3">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => bulkStatus([c.id], !c.published, false)}
                    title={c.published ? "Click to set to Draft" : "Click to Publish"}
                    className={`rounded-md px-2.5 py-0.5 text-xs font-semibold transition disabled:opacity-50 ${
                      c.published
                        ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {c.published ? "Published" : "Draft"}
                  </button>
                  {c.live === 0 && <span className="mt-0.5 block text-[11px] text-slate-400">0 live</span>}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  {confirmId === c.id ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="text-xs text-rose-600">Delete?</span>
                      <button onClick={() => setConfirmId(null)} className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">No</button>
                      <button disabled={pending} onClick={() => remove(c)} className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50">Yes</button>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5">
                      <a href={`/collections/${c.handle}`} target="_blank" rel="noreferrer" title="View in store" aria-label="View in store" className="grid h-8 w-8 place-items-center rounded-lg text-sky-500 hover:bg-sky-50"><Eye size={16} /></a>
                      <Link href={`/admin/collections/${c.numericId}`} title="Edit" aria-label="Edit" className="grid h-8 w-8 place-items-center rounded-lg text-amber-500 hover:bg-amber-50"><Pencil size={16} /></Link>
                      <button onClick={() => setConfirmId(c.id)} title="Delete" aria-label="Delete" className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 size={16} /></button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCheck, Eye, ImageOff, Pencil, Trash2, XCircle } from "lucide-react";
import { deleteCollectionAction } from "./actions";

export interface CollectionRow {
  index: number;
  id: string;
  numericId: string;
  title: string;
  handle: string;
  image: string;
  smart: boolean;
  products: number;
  live: number;
  sold: number;
  inMenu: boolean;
}

export function CollectionRows({ rows }: { rows: CollectionRow[] }) {
  const router = useRouter();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  function remove(r: CollectionRow) {
    start(async () => {
      const res = await deleteCollectionAction(r.id);
      setConfirmId(null);
      if (res.ok) router.refresh();
      else setErr(res.error || "Could not delete.");
    });
  }

  if (!rows.length) return <p className="px-5 py-14 text-center text-sm text-slate-400">Sorry! No result found.</p>;

  return (
    <div className="overflow-x-auto">
      {err && <p className="mx-5 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{err}</p>}
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="px-5 py-3.5">#</th>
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
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="px-5 py-3 text-slate-500">{c.index}</td>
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
                {c.live > 0 ? (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">Active</span>
                ) : (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Empty</span>
                )}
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
  );
}

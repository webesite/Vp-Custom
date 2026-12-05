"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Printer, Trash2 } from "lucide-react";
import type { OrderStatus } from "@/lib/admin/order-workflow";
import { Card, STATUS_LABEL } from "../../_components/ui";
import { changeOrderStatus, deleteOrderAction, updateOrderNoteAction, updateReturnStatusAction } from "../actions";

export function OrderDetailClient({
  id,
  next,
  adminNote: initialNote,
  returnStatus: initialRet,
}: {
  id: string;
  status: OrderStatus;
  next: OrderStatus[];
  adminNote: string;
  returnStatus: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState(initialNote);
  const [ret, setRet] = useState(initialRet);
  const [msg, setMsg] = useState("");

  function move(s: OrderStatus) {
    setMsg("");
    start(async () => {
      const r = await changeOrderStatus(id, s);
      if (r.ok) {
        setMsg(`Updated to ${STATUS_LABEL[s]}.`);
        router.refresh();
      } else setMsg(r.error || "Failed");
    });
  }

  function saveNote() {
    setMsg("");
    start(async () => {
      const r = await updateOrderNoteAction(id, note);
      setMsg(r.ok ? "Note saved." : r.error || "Failed");
      if (r.ok) router.refresh();
    });
  }

  function saveReturn(val: string) {
    setRet(val);
    start(async () => {
      const r = await updateReturnStatusAction(id, val);
      setMsg(r.ok ? "Return status updated." : r.error || "Failed");
      if (r.ok) router.refresh();
    });
  }

  function remove() {
    if (!confirm("Delete this order permanently?")) return;
    start(async () => {
      const r = await deleteOrderAction(id);
      if (r.ok) router.replace("/admin/orders");
      else setMsg(r.error || "Failed");
    });
  }

  return (
    <div className="space-y-4">
      <Card title="Actions">
        <div className="space-y-3 p-5">
          {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">{msg}</p>}
          <div className="flex flex-wrap gap-2">
            {next.map((s) => (
              <button
                key={s}
                disabled={pending}
                onClick={() => move(s)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  s === "cancelled" || s === "returned"
                    ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "bg-emerald-700 text-white hover:bg-emerald-800"
                } disabled:opacity-50`}
              >
                {pending && <Loader2 className="mr-1 inline animate-spin" size={12} />}
                Mark {STATUS_LABEL[s]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer size={13} /> Print slip
            </button>
          </div>
        </div>
      </Card>

      <Card title="Internal admin note">
        <div className="space-y-2 p-5">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Private note for staff…"
            className="w-full rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            disabled={pending}
            onClick={saveNote}
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            Save note
          </button>
        </div>
      </Card>

      <Card title="Return / refund request">
        <div className="space-y-2 p-5">
          <select
            value={ret}
            onChange={(e) => saveReturn(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">None</option>
            <option value="requested">Requested</option>
            <option value="approved">Approved</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </Card>

      <button
        type="button"
        disabled={pending}
        onClick={remove}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
      >
        <Trash2 size={14} /> Delete order
      </button>
    </div>
  );
}

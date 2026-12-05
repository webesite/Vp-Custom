"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteOrdersAction } from "./actions";

/**
 * Delete button with an inline "are you sure?" step.
 * After deleting: goes to `redirectTo` (e.g. the order list) or refreshes the page.
 */
export function DeleteOrderButton({
  ids,
  label = "Delete order",
  redirectTo,
  onDone,
  variant = "button",
}: {
  ids: string[];
  label?: string;
  redirectTo?: string;
  onDone?: (ok: boolean, text: string) => void;
  variant?: "button" | "menu";
}) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  function run() {
    setErr("");
    start(async () => {
      const r = await deleteOrdersAction(ids);
      onDone?.(r.ok, (r.ok ? r.message : r.error) || "");
      if (!r.ok) return setErr(r.error || "Could not delete.");
      setAsk(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  }

  if (!ask)
    return (
      <button
        type="button"
        disabled={!ids.length}
        onClick={() => setAsk(true)}
        className={
          variant === "menu"
            ? "block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
            : "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-40"
        }
      >
        {variant === "button" && <Trash2 size={14} />} {label}
      </button>
    );

  return (
    <span className={`inline-flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-3 py-1.5 text-sm text-rose-700 ${variant === "menu" ? "w-full" : ""}`}>
      <span className="font-medium">
        Delete {ids.length > 1 ? `${ids.length} orders` : "this order"} for ever?
      </span>
      <button type="button" disabled={pending} onClick={run} className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
        {pending && <Loader2 size={12} className="animate-spin" />} Yes, delete
      </button>
      <button type="button" onClick={() => setAsk(false)} className="rounded-md px-2 py-1 text-xs font-semibold hover:bg-rose-100">No</button>
      {err && <span className="w-full text-xs">{err}</span>}
    </span>
  );
}

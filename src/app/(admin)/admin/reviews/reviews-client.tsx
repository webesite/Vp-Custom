"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import type { ReviewRow } from "@/lib/admin/reviews";
import { Card, dateTime } from "../_components/ui";
import { createReviewAction, deleteReviewAction, setReviewStatusAction } from "./actions";

export function ReviewsClient({ reviews, products }: { reviews: ReviewRow[]; products: { id: string; title: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [productId, setProductId] = useState(products[0]?.id || "");
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState("5");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!productId) return;
    start(async () => {
      await createReviewAction({ productId: Number(productId), authorName, rating: Number(rating), title, body, verified: true });
      setAuthorName("");
      setTitle("");
      setBody("");
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card title="Add review" className="lg:col-span-1">
        <form onSubmit={submit} className="space-y-3 p-5 text-sm">
          <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Author name" required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <select value={rating} onChange={(e) => setRating(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>
            ))}
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Headline" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Review text" rows={3} required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <button disabled={pending} type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800">
            <Plus size={14} /> Add review
          </button>
        </form>
      </Card>

      <Card title={`Reviews (${reviews.length})`} className="lg:col-span-2">
        <div className="divide-y divide-slate-100">
          {reviews.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-400">No reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-4 px-5 py-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">{r.productTitle}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                      <Star size={12} fill="currentColor" /> {r.rating}
                    </span>
                    <span className={`rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${r.status === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                      {r.status}
                    </span>
                  </div>
                  {r.title && <p className="mt-1 font-medium text-slate-800">{r.title}</p>}
                  <p className="mt-0.5 text-xs text-slate-600">{r.body}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{r.authorName} · {dateTime(r.createdAt)}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    disabled={pending}
                    onClick={() => start(async () => { await setReviewStatusAction(r.id, r.status === "approved" ? "hidden" : "approved"); router.refresh(); })}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title={r.status === "approved" ? "Hide" : "Approve"}
                  >
                    {r.status === "approved" ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button
                    disabled={pending}
                    onClick={() => start(async () => { await deleteReviewAction(r.id); router.refresh(); })}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

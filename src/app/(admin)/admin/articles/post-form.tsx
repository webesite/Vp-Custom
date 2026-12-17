"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Search, Trash2, X } from "lucide-react";
import { Field, ImageInput, SaveBar, Section, Toggle, inputCls, useDirty, useSaver } from "../_components/kit";
import { SlugInput } from "../_components/slug-input";
import { RichText } from "../_components/rich-text";
import { deletePostAction, savePostAction } from "./actions";

export interface PostValues {
  title: string;
  handle: string;
  body: string;
  summary: string;
  tags: string;
  author: string;
  isPublished: boolean;
  publishDate: string;
  imageUrl: string;
  category: string;
  quickAnswer: string;
  productSlugs: string[];
  authorId: string;
  seoTitle: string;
  seoDescription: string;
}

export function PostForm({
  id,
  blogId,
  blogHandle,
  initial,
  categories,
  products,
  authors = [],
}: {
  id?: string;
  blogId: number;
  blogHandle: string;
  initial: PostValues;
  categories: string[];
  products: { handle: string; title: string }[];
  authors?: { id: string; name: string; role: string }[];
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [pq, setPq] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const { dirty } = useDirty(v);
  const { saving, message, run } = useSaver();
  const set = (p: Partial<PostValues>) => setV((x) => ({ ...x, ...p }));
  const results = pq ? products.filter((p) => p.title.toLowerCase().includes(pq.toLowerCase()) && !v.productSlugs.includes(p.handle)).slice(0, 6) : [];

  async function save() {
    let newId = id;
    const ok = await run(async () => {
      const r = await savePostAction({
        ...(id ? { id } : {}),
        blogId,
        title: v.title,
        handle: v.handle,
        body: v.body,
        summary: v.summary,
        tags: v.tags,
        author: v.author,
        isPublished: v.isPublished,
        publishDate: v.publishDate ? new Date(v.publishDate + "T08:00:00Z").toISOString() : undefined,
        imageUrl: v.imageUrl !== initial.imageUrl ? v.imageUrl : undefined,
        category: v.category,
        quickAnswer: v.quickAnswer,
        productSlugs: v.productSlugs,
        authorId: v.authorId,
        seoTitle: v.seoTitle,
        seoDescription: v.seoDescription,
      });
      if (r.ok && r.id) newId = r.id;
      return r;
    });
    if (ok && newId) router.replace(`/admin/articles/${newId}?saved=${Date.now()}`);
  }

  async function remove() {
    if (!id) return;
    const r = await deletePostAction(id);
    if (r.ok) router.replace("/admin/articles");
  }

  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <Link href="/admin/articles" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60" aria-label="Back">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="flex-1 truncate text-xl font-semibold text-slate-900">{id ? v.title || "Post" : "New post"}</h1>
        {id && initial.handle && (
          <a href={`/blogs/${blogHandle}/${initial.handle}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60">
            <ExternalLink size={15} /> View
          </a>
        )}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Section title="Post">
            <div className="space-y-4">
              <Field label="Title">
                <input value={v.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} />
              </Field>
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">Content</span>
                <RichText value={v.body} onChange={(b) => set({ body: b })} minHeight={320} />
              </div>
              <Field label="Summary (shown on the blog list and to Google)">
                <textarea rows={3} value={v.summary} onChange={(e) => set({ summary: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Quick answer (box at the top of the post)">
                <textarea rows={3} value={v.quickAnswer} onChange={(e) => set({ quickAnswer: e.target.value })} className={inputCls} />
              </Field>
            </div>
          </Section>
          <Section title="SEO (Google)" desc="Empty = the post title and the summary, as before.">
            <div className="space-y-3">
              <Field label="Meta title" hint={`${v.seoTitle.length} / 60`}>
                <input value={v.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} placeholder={`${v.title || "Post title"} | Vape Pods UAE Blog`} className={inputCls} />
              </Field>
              <Field label="Meta description" hint={`${v.seoDescription.length} / 160`}>
                <textarea rows={2} value={v.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} placeholder={v.summary.slice(0, 160)} className={inputCls} />
              </Field>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="truncate text-[12px] text-slate-500">
                  vappods.ae/blogs/{blogHandle}/{v.handle || "…"}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[16px] leading-snug text-[#1a0dab]">{v.seoTitle || `${v.title || "Post title"} | Vape Pods UAE Blog`}</p>
                <p className="mt-0.5 line-clamp-2 text-[13px] text-slate-600">{v.seoDescription || v.summary || "—"}</p>
              </div>
            </div>
          </Section>
          <Section title="Products mentioned" desc="Shown as product cards in the post.">
            <div className="space-y-2">
              {v.productSlugs.map((h) => (
                <div key={h} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                  <span className="flex-1 truncate">{products.find((p) => p.handle === h)?.title || h}</span>
                  <button type="button" onClick={() => set({ productSlugs: v.productSlugs.filter((x) => x !== h) })} className="text-slate-400 hover:text-rose-600" aria-label="Remove">
                    <X size={14} />
                  </button>
                </div>
              ))}
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Add a product" className={`${inputCls} pl-9`} />
              </div>
              {results.map((p) => (
                <button
                  type="button"
                  key={p.handle}
                  onClick={() => {
                    set({ productSlugs: [...v.productSlugs, p.handle] });
                    setPq("");
                  }}
                  className="block w-full truncate rounded px-3 py-1.5 text-left text-sm hover:bg-emerald-50"
                >
                  {p.title}
                </button>
              ))}
            </div>
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Visibility">
            <div className="space-y-3">
              <Toggle checked={v.isPublished} onChange={(x) => set({ isPublished: x })} label={v.isPublished ? "Published" : "Draft (hidden)"} />
              <Field label="Publish date">
                <input type="date" value={v.publishDate} onChange={(e) => set({ publishDate: e.target.value })} className={inputCls} />
              </Field>
            </div>
          </Section>
          <Section title="Cover image">
            <ImageInput value={v.imageUrl} onChange={(u) => set({ imageUrl: u })} />
          </Section>
          <Section title="Details">
            <div className="space-y-3">
              <Field label="Category">
                <input list="blog-cats" value={v.category} onChange={(e) => set({ category: e.target.value })} className={inputCls} />
                <datalist id="blog-cats">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Author" hint={authors.length ? "Profile shown under the post (Blog → Authors)." : undefined}>
                {authors.length ? (
                  <select
                    value={v.authorId}
                    onChange={(e) => {
                      const a = authors.find((x) => x.id === e.target.value);
                      set({ authorId: e.target.value, author: a ? a.name : "Vape Pods Team" });
                    }}
                    className={inputCls}
                  >
                    <option value="">Vape Pods Experts (no profile)</option>
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.role ? ` — ${a.role}` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input value={v.author} onChange={(e) => set({ author: e.target.value })} className={inputCls} />
                )}
                <Link href="/admin/articles/authors" className="mt-1.5 inline-block text-xs font-semibold text-emerald-700 hover:underline">
                  Manage authors →
                </Link>
              </Field>
              <Field label="Tags" hint="Comma separated">
                <input value={v.tags} onChange={(e) => set({ tags: e.target.value })} className={inputCls} />
              </Field>
              <Field label="URL handle" hint={id ? "Locked to protect live post links." : "Empty = made from the title."}>
                <SlugInput
                  prefix="/blogs/news/"
                  value={v.handle}
                  onChange={(val) => set({ handle: val })}
                  lockedByDefault={Boolean(id)}
                />
              </Field>
            </div>
          </Section>
          {id && (
            <section className="rounded-xl border border-rose-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-rose-700">Delete post</h2>
              {confirmDel ? (
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={remove} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white">
                    Yes, delete
                  </button>
                  <button type="button" onClick={() => setConfirmDel(false)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">
                    Keep it
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDel(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </section>
          )}
        </div>
      </div>
      <SaveBar dirty={dirty || !id} saving={saving} message={message} onSave={save} />
    </div>
  );
}

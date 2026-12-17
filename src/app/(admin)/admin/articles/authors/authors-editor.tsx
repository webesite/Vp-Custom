"use client";

import { useState } from "react";
import { ExternalLink, Plus, Trash2, UserRound, X } from "lucide-react";
import { Field, ImageInput, SaveBar, Section, inputCls, useDirty, useSaver } from "../../_components/kit";
import { saveAuthorsAction } from "./actions";
import type { BlogAuthor } from "./lib";

const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

function blank(): BlogAuthor {
  return {
    id: `a${Date.now().toString(36)}`,
    name: "",
    slug: "",
    role: "",
    bio: "",
    photo: "",
    expertise: [],
    links: [{ label: "LinkedIn", url: "" }],
  };
}

export function AuthorsEditor({ initial }: { initial: BlogAuthor[] }) {
  const [list, setList] = useState<BlogAuthor[]>(initial);
  const [active, setActive] = useState(initial[0]?.id || "");
  const [topics, setTopics] = useState<Record<string, string>>(() => Object.fromEntries(initial.map((a) => [a.id, a.expertise.join(", ")])));
  const { dirty, reset } = useDirty({ list, topics });
  const { saving, message, run } = useSaver();
  const cur = list.find((a) => a.id === active);
  const patch = (p: Partial<BlogAuthor>) => setList((l) => l.map((a) => (a.id === active ? { ...a, ...p } : a)));

  function add() {
    const a = blank();
    setList((l) => [...l, a]);
    setTopics((t) => ({ ...t, [a.id]: "" }));
    setActive(a.id);
  }

  function remove() {
    if (!cur || !confirm(`Remove the author "${cur.name || "new author"}"? Their posts stay.`)) return;
    const rest = list.filter((a) => a.id !== cur.id);
    setList(rest);
    setActive(rest[0]?.id || "");
  }

  async function save() {
    const badLink = list.some((a) => a.links.some((l) => l.url.trim() && !/^https:\/\//.test(l.url.trim())));
    if (badLink) {
      window.alert("Please fix profile links so every link starts with https:// before saving.");
      return;
    }
    const out = list.map((a) => ({
      ...a,
      slug: a.slug || slugOf(a.name),
      expertise: (topics[a.id] || "").split(",").map((x) => x.trim()).filter(Boolean),
    }));
    await run(() => saveAuthorsAction(out), reset);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-2">
        {list.map((a) => (
          <button
            type="button"
            key={a.id}
            onClick={() => setActive(a.id)}
            className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left ring-1 ${
              a.id === active ? "bg-emerald-50 ring-emerald-400" : "bg-white ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {a.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-400">
                <UserRound size={18} />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{a.name || "New author"}</span>
              <span className="block truncate text-xs text-slate-500">{a.role || "—"}</span>
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={add}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus size={16} /> Add author
        </button>
      </aside>

      {cur ? (
        <div className="space-y-5">
          <Section
            title="Profile"
            desc="Only true information: Google and customers trust a real, checkable person."
            action={
              <div className="flex items-center gap-2">
                {cur.name && (
                  <a
                    href={`/blogs/author/${cur.slug || slugOf(cur.name)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
                  >
                    <ExternalLink size={14} /> View
                  </a>
                )}
                <button
                  type="button"
                  onClick={remove}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[180px_1fr]">
              <Field label="Photo" hint="Square, a real face works best.">
                <ImageInput value={cur.photo} onChange={(url) => patch({ photo: url })} small />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <input value={cur.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Full name" className={inputCls} />
                </Field>
                <Field label="Role / title" hint="e.g. Founder, Product specialist">
                  <input value={cur.role} onChange={(e) => patch({ role: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Page address" hint={`/blogs/author/${cur.slug || slugOf(cur.name) || "…"}`} className="sm:col-span-2">
                  <input
                    value={cur.slug}
                    onChange={(e) => patch({ slug: slugOf(e.target.value) })}
                    placeholder={slugOf(cur.name) || "name"}
                    className={`${inputCls} font-mono text-xs`}
                  />
                </Field>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <Field label="Short bio" hint="Experience with the products, years in the trade, what they help customers with.">
                <textarea rows={5} value={cur.bio} onChange={(e) => patch({ bio: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Topics" hint="Comma separated, e.g. IQOS, disposable vapes, e-liquids">
                <input
                  value={topics[cur.id] || ""}
                  onChange={(e) => setTopics((t) => ({ ...t, [cur.id]: e.target.value }))}
                  className={inputCls}
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Profile links"
            desc="Full https:// addresses of the author's own profiles. Shown on the author page and under posts, and told to Google (sameAs)."
          >
            <div className="space-y-2">
              {cur.links.map((l, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={l.label}
                    onChange={(e) => patch({ links: cur.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                    placeholder="LinkedIn"
                    className={`${inputCls} max-w-[160px]`}
                  />
                  <input
                    value={l.url}
                    onChange={(e) => patch({ links: cur.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })}
                    placeholder="https://www.linkedin.com/in/…"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => patch({ links: cur.links.filter((_, j) => j !== i) })}
                    aria-label="Remove link"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => patch({ links: [...cur.links, { label: "", url: "" }] })}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
              >
                <Plus size={14} /> Add link
              </button>
              {cur.links.some((l) => l.url && !/^https:\/\//.test(l.url)) && (
                <p className="text-xs text-rose-600">Links must start with https:// — others are not saved.</p>
              )}
            </div>
          </Section>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No authors yet. Click “Add author”.
        </div>
      )}
      <SaveBar dirty={dirty} saving={saving} onSave={save} message={message} />
    </div>
  );
}

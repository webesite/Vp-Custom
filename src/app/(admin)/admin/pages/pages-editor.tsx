"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, FileText, HelpCircle, Image as ImageIcon, Loader2, Plus, Trash2, X } from "lucide-react";
import { RichText } from "../_components/rich-text";
import { Field, ImageInput, SaveBar, Section, Toggle, inputCls, useDirty, useSaver } from "../_components/kit";
import { TemplateSectionsEditor } from "../_components/template-sections-editor";
import type { EditorSectionItem } from "@/lib/admin/template-editor";
import { createPageAction, deletePageAction, savePageAction } from "./actions";

type Template = "text" | "banner" | "faq";
export interface P {
  id: string;
  handle: string;
  title: string;
  body: string;
  template: Template;
  published: boolean;
  custom: boolean;
  seo: { title: string; description: string };
  banner: { image: string; heading: string; text: string; buttonText: string; buttonLink: string };
  faqs: { q: string; a: string }[];
}

const URL_OF: Record<string, string> = { about: "/about", "privacy-policy": "/privacy-policy", "terms-conditions": "/terms-conditions", contact: "/contact" };
const urlOf = (p: P) => URL_OF[p.handle] || `/pages/${p.handle}`;

const TEMPLATES: { key: Template; label: string; desc: string; icon: typeof FileText }[] = [
  { key: "text", label: "Text page", desc: "Title + content (policies, guides, notices).", icon: FileText },
  { key: "banner", label: "Banner + text", desc: "Big picture with heading and a button on top, then content (offers, brand pages).", icon: ImageIcon },
  { key: "faq", label: "Questions & answers", desc: "Intro text + a list of questions (shows as FAQ on Google).", icon: HelpCircle },
];

export function PagesEditor({
  pages,
  brandName = "Vape Pods UAE",
  wholesaleSections = [],
}: {
  pages: P[];
  brandName?: string;
  wholesaleSections?: EditorSectionItem[];
}) {
  const router = useRouter();
  const [list, setList] = useState(pages);
  const [active, setActive] = useState(pages[0]?.id || "");
  const { dirty, reset } = useDirty(list);
  const { saving, message, run } = useSaver();
  const [creating, setCreating] = useState(false);
  const cur = list.find((p) => p.id === active);
  const patch = (p: Partial<P>) => setList((l) => l.map((x) => (x.id === active ? { ...x, ...p } : x)));
  const templated = cur ? !URL_OF[cur.handle] : false;

  async function save() {
    const changed = list.filter((p) => JSON.stringify(p) !== JSON.stringify(pages.find((o) => o.id === p.id)));
    await run(async () => {
      for (const p of changed) {
        const r = await savePageAction({
          id: p.id, title: p.title, body: p.body, template: p.template, published: p.published, seo: p.seo, banner: p.banner, faqs: p.faqs,
        });
        if (!r.ok) return r;
      }
      return { ok: true, message: `Saved ${changed.length} page(s).` };
    }, reset);
  }

  async function remove() {
    if (!cur) return;
    const builtIn = !!URL_OF[cur.handle];
    const warn = builtIn
      ? `"${cur.title}" is linked from the website (footer / menu). After deleting, ${urlOf(cur)} ${cur.handle === "about" || cur.handle === "contact" ? "loses this text" : "shows “page not found”"}. Tip: switch it to Draft instead if you may need it again.\n\nDelete it?`
      : `Delete the page "${cur.title}"?`;
    if (!confirm(warn)) return;
    const ok = await run(() => deletePageAction(cur.id));
    if (!ok) return;
    const remaining = list.filter((x) => x.id !== cur.id);
    setList(remaining);
    setActive(remaining[0]?.id || "");
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {list.map((p) => (
          <button key={p.id} onClick={() => setActive(p.id)} className={`rounded-lg px-3.5 py-2 text-sm ${p.id === active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {p.title}
            {!p.published && <span className="ml-1.5 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-700">Draft</span>}
          </button>
        ))}
        <button onClick={() => setCreating(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
          <Plus size={15} /> New page
        </button>
      </div>

      {cur && (
        <div className="space-y-5">
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Title" className="min-w-[220px] flex-1"><input value={cur.title} onChange={(e) => patch({ title: e.target.value })} className={inputCls} /></Field>
              <div className="pb-1.5"><Toggle checked={cur.published} onChange={(b) => patch({ published: b })} label={cur.published ? "Live" : "Draft"} /></div>
              <a href={urlOf(cur)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"><ExternalLink size={15} /> View</a>
              <button onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"><Trash2 size={15} /> Delete</button>
            </div>
            <p className="text-xs text-slate-500">
              Address: <span className="font-mono">{urlOf(cur)}</span>
              {!cur.published &&
                (cur.handle === "about" || cur.handle === "contact"
                  ? " — Draft: the page stays, but this text is not shown."
                  : " — Draft: visitors see “page not found”.")}
            </p>

          {templated && (
              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Template</span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => patch({ template: t.key })}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left ${cur.template === t.key ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <t.icon size={18} className="mt-0.5 shrink-0 text-emerald-700" />
                      <span><span className="block text-sm font-semibold text-slate-800">{t.label}</span><span className="block text-xs text-slate-500">{t.desc}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {templated && cur.template === "banner" && (
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <Field label="Banner picture" className="sm:col-span-2"><ImageInput value={cur.banner.image} onChange={(url) => patch({ banner: { ...cur.banner, image: url } })} /></Field>
                <Field label="Banner heading"><input value={cur.banner.heading} onChange={(e) => patch({ banner: { ...cur.banner, heading: e.target.value } })} placeholder={cur.title} className={inputCls} /></Field>
                <Field label="Banner text"><input value={cur.banner.text} onChange={(e) => patch({ banner: { ...cur.banner, text: e.target.value } })} className={inputCls} /></Field>
                <Field label="Button text"><input value={cur.banner.buttonText} onChange={(e) => patch({ banner: { ...cur.banner, buttonText: e.target.value } })} placeholder="Shop now" className={inputCls} /></Field>
                <Field label="Button link" hint="e.g. /collections/juul"><input value={cur.banner.buttonLink} onChange={(e) => patch({ banner: { ...cur.banner, buttonLink: e.target.value } })} placeholder="/collections" className={inputCls} /></Field>
              </div>
            )}

            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">{templated && cur.template === "faq" ? "Intro text (optional)" : "Content"}</span>
              <RichText key={cur.id} value={cur.body} onChange={(b) => patch({ body: b })} minHeight={templated && cur.template === "faq" ? 180 : 420} />
            </div>

            {templated && cur.template === "faq" && (
              <div className="space-y-3">
                <span className="block text-[13px] font-medium text-slate-700">Questions & answers</span>
                {cur.faqs.map((f, i) => (
                  <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3">
                    <div className="flex gap-2">
                      <input value={f.q} onChange={(e) => patch({ faqs: cur.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} placeholder="Question" className={inputCls} />
                      <button onClick={() => patch({ faqs: cur.faqs.filter((_, j) => j !== i) })} aria-label="Remove" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"><X size={16} /></button>
                    </div>
                    <textarea rows={3} value={f.a} onChange={(e) => patch({ faqs: cur.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} placeholder="Answer" className={inputCls} />
                  </div>
                ))}
                <button onClick={() => patch({ faqs: [...cur.faqs, { q: "", a: "" }] })} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"><Plus size={14} /> Add question</button>
              </div>
            )}
          </section>

          {cur.handle.includes("wholesale") && wholesaleSections.length > 0 && (
            <TemplateSectionsEditor
              filename="templates/page.wholesale.json"
              sections={wholesaleSections}
              title="Wholesale Page Sections (Frontend Order)"
              subtitle="Customize Hero, Benefits, Catalog, Compliance, Inquiry Form, Process, and FAQs."
            />
          )}

          {templated && (
            <Section title="SEO (Google)" desc="Empty = the page title, and a short line made from it.">
              <div className="grid grid-cols-1 gap-3">
                <Field label="Meta title" hint={`${cur.seo.title.length} / 60`}><input value={cur.seo.title} onChange={(e) => patch({ seo: { ...cur.seo, title: e.target.value } })} placeholder={`${cur.title} | ${brandName}`} className={inputCls} /></Field>
                <Field label="Meta description" hint={`${cur.seo.description.length} / 160`}><textarea rows={2} value={cur.seo.description} onChange={(e) => patch({ seo: { ...cur.seo, description: e.target.value } })} className={inputCls} /></Field>
              </div>
            </Section>
          )}
          {!templated && <p className="text-xs text-slate-500">This page has its own design; its Google title and description are on Settings → SEO & site icon.</p>}
        </div>
      )}
      <SaveBar dirty={dirty} saving={saving} message={message} onSave={save} />
      {creating && <NewPage onClose={() => setCreating(false)} onCreated={() => { setCreating(false); router.refresh(); }} />}
    </div>
  );
}

function NewPage({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [handle, setHandle] = useState("");
  const [template, setTemplate] = useState<Template>("text");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const slug = (handle || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  async function create() {
    setBusy(true);
    setErr("");
    const r = await createPageAction({ title, handle: slug, template });
    setBusy(false);
    if (!r.ok) return setErr(r.error || "Could not create the page.");
    onCreated();
  }
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-base font-semibold text-slate-900">New page</p>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={16} /></button>
        </div>
        <div className="space-y-3">
          <Field label="Title"><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Shipping policy" className={inputCls} /></Field>
          <Field label="Address" hint={`The page will be at /pages/${slug || "…"}`}><input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={slug || "shipping-policy"} className={inputCls} /></Field>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Template</span>
            <div className="space-y-2">
              {TEMPLATES.map((t) => (
                <button key={t.key} onClick={() => setTemplate(t.key)} className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left ${template === t.key ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}>
                  <t.icon size={18} className="mt-0.5 shrink-0 text-emerald-700" />
                  <span><span className="block text-sm font-semibold text-slate-800">{t.label}</span><span className="block text-xs text-slate-500">{t.desc}</span></span>
                </button>
              ))}
            </div>
          </div>
          {err && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
          <p className="text-xs text-slate-500">It starts as a draft. To show it in the menu, add it under Website → Menu.</p>
          <button disabled={!title.trim() || busy} onClick={create} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy && <Loader2 size={15} className="animate-spin" />} Create page
          </button>
        </div>
      </div>
    </div>
  );
}

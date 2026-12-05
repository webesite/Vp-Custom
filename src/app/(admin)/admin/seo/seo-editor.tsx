"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Field, ImageInput, SaveBar, Section, inputCls, useDirty, useSaver } from "../_components/kit";
import { saveSeoSettingsAction } from "./actions";
import type { SeoSettings } from "./lib";

type Cur = Record<string, { title: string; description: string }>;

function Counter({ n, good, max }: { n: number; good: number; max: number }) {
  const tone = n === 0 ? "text-slate-400" : n <= good ? "text-emerald-600" : n <= max ? "text-amber-600" : "text-rose-600";
  return <span className={`text-[11px] font-medium ${tone}`}>{n} / {good}</span>;
}

export function SeoEditor({
  initial,
  pages,
  site,
  current,
}: {
  initial: SeoSettings;
  pages: { path: string; label: string }[];
  site: string;
  current: Cur;
}) {
  const [v, setV] = useState<SeoSettings>({
    pages: initial.pages || {},
    favicon: initial.favicon || "",
    appleIcon: initial.appleIcon || "",
  });
  const [active, setActive] = useState(pages[0].path);
  const { dirty, reset } = useDirty(v);
  const { saving, message, run } = useSaver();
  const p = v.pages[active] || {};
  const cur = current[active] || { title: "", description: "" };
  const patch = (x: Partial<typeof p>) => setV({ ...v, pages: { ...v.pages, [active]: { ...p, ...x } } });
  const shownTitle = p.title?.trim() || cur.title;
  const shownDesc = p.description?.trim() || cur.description;

  return (
    <div className="space-y-5">
      <Section title="Pages" desc="Pick a page, then write how it should look on Google.">
        <div className="mb-4 flex flex-wrap gap-1.5">
          {pages.map((x) => {
            const set = !!(v.pages[x.path]?.title || v.pages[x.path]?.description || v.pages[x.path]?.image);
            return (
              <button
                type="button"
                key={x.path}
                onClick={() => setActive(x.path)}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  x.path === active ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {x.label}
                {set && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 align-middle" />}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            <Field label="Meta title" hint="Best 50–60 characters. Empty = current title.">
              <input value={p.title || ""} onChange={(e) => patch({ title: e.target.value })} placeholder={cur.title} className={inputCls} />
              <div className="mt-1 text-right">
                <Counter n={(p.title || "").length} good={60} max={70} />
              </div>
            </Field>
            <Field label="Meta description" hint="Best 120–160 characters. Empty = current description.">
              <textarea rows={3} value={p.description || ""} onChange={(e) => patch({ description: e.target.value })} placeholder={cur.description} className={inputCls} />
              <div className="mt-1 text-right">
                <Counter n={(p.description || "").length} good={160} max={200} />
              </div>
            </Field>
            <Field label="Share picture" hint="Shown when the link is shared on WhatsApp, Facebook… (1200×630 is ideal).">
              <ImageInput value={p.image || ""} onChange={(url) => patch({ image: url })} />
            </Field>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Google preview</p>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="truncate text-[12px] text-slate-500">
                {site.replace(/^https?:\/\//, "")}
                {active === "/" ? "" : active}
              </p>
              <p className="mt-1 line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">{shownTitle || "—"}</p>
              <p className="mt-1 line-clamp-3 text-[13px] leading-snug text-slate-600">{shownDesc || "—"}</p>
            </div>
            <a href={active} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
              <ExternalLink size={14} /> Open page
            </a>
          </div>
        </div>
      </Section>

      <Section title="Site icon" desc="Empty = the current site icon. Use a square PNG (at least 512×512).">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Browser tab icon (favicon)" hint="Small icon next to the page name in the browser tab and on Google.">
            <ImageInput value={v.favicon || ""} onChange={(url) => setV({ ...v, favicon: url })} small />
          </Field>
          <Field label="Phone home-screen icon" hint="Used by iPhone 'Add to Home Screen' and bookmarks. Empty = the favicon.">
            <ImageInput value={v.appleIcon || ""} onChange={(url) => setV({ ...v, appleIcon: url })} small />
          </Field>
        </div>
      </Section>

      <SaveBar dirty={dirty} saving={saving} message={message} onSave={() => run(() => saveSeoSettingsAction(v), reset)} />
    </div>
  );
}

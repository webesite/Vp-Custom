"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, SearchCheck, XCircle } from "lucide-react";
import { Field, SaveBar, Section, inputCls, useDirty, useSaver } from "../_components/kit";
import type { TrackingConfig } from "@/lib/admin/extras";
import { checkTrackingAction, saveTrackingAction } from "./actions";

type K = keyof TrackingConfig;

const GROUPS: { title: string; desc: string; items: { key: K; label: string; placeholder: string; hint: string; where: string; whereUrl: string }[] }[] = [
  {
    title: "Verify the website (ownership)",
    desc: "Choose “HTML tag” in Search Console, copy the code inside content=\"…\", paste it here, Save, then press Verify.",
    items: [
      {
        key: "gscCode",
        label: "Google Search Console",
        placeholder: "google-site-verification code",
        hint: "Search Console → Add property → URL prefix → HTML tag.",
        where: "Open Search Console",
        whereUrl: "https://search.google.com/search-console",
      },
    ],
  },
  {
    title: "Analytics & tags",
    desc: "These load after the page is ready, so they do not slow the shop. Not loaded on the admin panel.",
    items: [
      {
        key: "gaId",
        label: "Google Analytics 4 — Measurement ID",
        placeholder: "G-XXXXXXXXXX",
        hint: "Analytics → Admin → Data streams → your web stream → Measurement ID.",
        where: "Open Analytics",
        whereUrl: "https://analytics.google.com",
      },
      {
        key: "gtmId",
        label: "Google Tag Manager — Container ID",
        placeholder: "GTM-XXXXXXX",
        hint: "Only if you use Tag Manager. If GA4 is also inside Tag Manager, leave the GA4 box empty (no double counting).",
        where: "Open Tag Manager",
        whereUrl: "https://tagmanager.google.com",
      },
      {
        key: "metaPixelId",
        label: "Meta Pixel ID",
        placeholder: "123456789012345",
        hint: "Events Manager → Data sources → your pixel → Pixel ID (numbers only).",
        where: "Open Events Manager",
        whereUrl: "https://business.facebook.com/events_manager2",
      },
      {
        key: "clarityId",
        label: "Microsoft Clarity — Project ID",
        placeholder: "abcd1234ef",
        hint: "Clarity → Settings → Overview → Project ID.",
        where: "Open Clarity",
        whereUrl: "https://clarity.microsoft.com",
      },
    ],
  },
];

export function TrackingForm({ initial }: { initial: TrackingConfig }) {
  const [v, setV] = useState<TrackingConfig>(initial);
  const { dirty, reset } = useDirty(v);
  const { saving, message, run } = useSaver();
  const [checking, setChecking] = useState(false);
  const [check, setCheck] = useState<Record<string, boolean> | null>(null);
  const [checkErr, setCheckErr] = useState("");

  async function save() {
    await run(async () => {
      const r = await saveTrackingAction(v);
      if (r.saved) setV(r.saved);
      setCheck(null);
      return r;
    }, reset);
  }
  async function runCheck() {
    setChecking(true);
    setCheckErr("");
    const r = await checkTrackingAction(v);
    setChecking(false);
    if (r.ok && r.results) setCheck(r.results);
    else setCheckErr(r.error || "Could not check.");
  }

  return (
    <div className="space-y-5">
      {GROUPS.map((g) => (
        <Section key={g.title} title={g.title} desc={g.desc}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {g.items.map((it) => {
              const st = check && v[it.key] ? check[it.key] : null;
              return (
                <div key={it.key} className="rounded-xl border border-slate-200 p-3.5">
                  <Field label={it.label} hint={it.hint}>
                    <input
                      value={v[it.key]}
                      onChange={(e) => setV({ ...v, [it.key]: e.target.value })}
                      placeholder={it.placeholder}
                      spellCheck={false}
                      className={`${inputCls} font-mono text-xs`}
                    />
                  </Field>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <a href={it.whereUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                      {it.where} <ExternalLink size={12} />
                    </a>
                    {!v[it.key] ? (
                      <span className="text-slate-400">Not set</span>
                    ) : st === null ? (
                      <span className="text-slate-500">Set</span>
                    ) : st ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                        <CheckCircle2 size={13} /> On the website
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                        <XCircle size={13} /> Not found yet
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      ))}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <button
          onClick={runCheck}
          disabled={checking || dirty}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {checking ? <Loader2 size={15} className="animate-spin" /> : <SearchCheck size={15} />} Check on website
        </button>
        <p className="text-xs text-slate-500">
          {dirty ? "Save first, then check." : "Opens the live home page and looks for each code. After a new save, wait a minute before checking."}
          {checkErr && <span className="ml-2 text-rose-600">{checkErr}</span>}
        </p>
      </div>
      <SaveBar dirty={dirty} saving={saving} message={message} onSave={save} />
    </div>
  );
}

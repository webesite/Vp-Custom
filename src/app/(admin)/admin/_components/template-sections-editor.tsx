"use client";

import { useState } from "react";
import { Check, ChevronDown, Eye, EyeOff, Loader2, Save } from "lucide-react";
import type { EditorFieldDef, EditorSectionItem } from "@/lib/admin/template-editor";
import { saveTemplateSectionDataAction } from "../content/template-editor-actions";
import { Field, ImageInput, Toggle, inputCls } from "./kit";
import { RichText } from "./rich-text";
import { HtmlContentField } from "./html-content";

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: EditorFieldDef;
  value: unknown;
  onChange: (val: unknown) => void;
}) {
  const strVal = value == null ? "" : String(value);
  const t = field.type;

  if (t === "checkbox") {
    return (
      <div className="pt-1">
        <Toggle checked={Boolean(value)} onChange={(v) => onChange(v)} label={field.label} />
      </div>
    );
  }

  if (t === "html") {
    return (
      <Field label={field.label} hint={field.info} className="sm:col-span-2">
        <HtmlContentField value={strVal} onChange={(html) => onChange(html)} />
      </Field>
    );
  }

  if (t === "richtext" || (typeof value === "string" && /<\/?(p|h[1-6]|ul|ol|li|strong|em|br)\b/i.test(value))) {
    return (
      <Field label={field.label} hint={field.info} className="sm:col-span-2">
        <RichText value={strVal} onChange={(html) => onChange(html)} minHeight={90} />
      </Field>
    );
  }

  if (t === "image_picker") {
    return (
      <Field label={field.label} hint={field.info} className="sm:col-span-2">
        <ImageInput value={strVal} onChange={(url) => onChange(url)} />
      </Field>
    );
  }

  if (t === "textarea") {
    return (
      <Field label={field.label} hint={field.info} className="sm:col-span-2">
        <textarea rows={3} value={strVal} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      </Field>
    );
  }

  if (t === "select" && field.options?.length) {
    return (
      <Field label={field.label} hint={field.info}>
        <select value={strVal} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
    );
  }

  if (t === "color") {
    return (
      <Field label={field.label} hint={field.info}>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(strVal) ? strVal : "#10b981"}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
          />
          <input value={strVal} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        </div>
      </Field>
    );
  }

  if (t === "number" || t === "range") {
    return (
      <Field label={field.label} hint={field.info}>
        <input
          type="number"
          value={strVal}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          className={inputCls}
        />
      </Field>
    );
  }

  return (
    <Field label={field.label} hint={field.info}>
      <input value={strVal} onChange={(e) => onChange(e.target.value)} className={inputCls} />
    </Field>
  );
}

export function TemplateSectionsEditor({
  filename,
  sections: initialSections,
  title,
  subtitle,
}: {
  filename: string;
  sections: EditorSectionItem[];
  title?: string;
  subtitle?: string;
}) {
  const [list, setList] = useState<EditorSectionItem[]>(initialSections);
  const [openId, setOpenId] = useState<string | null>(initialSections[0]?.id ?? null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  const updateSetting = (secId: string, key: string, val: unknown) => {
    setList((prev) =>
      prev.map((s) => (s.id === secId ? { ...s, values: { ...s.values, [key]: val } } : s)),
    );
  };

  const updateBlockSetting = (secId: string, blockId: string, key: string, val: unknown) => {
    setList((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              blocks: s.blocks.map((b) =>
                b.id === blockId ? { ...b, values: { ...b.values, [key]: val } } : b,
              ),
            }
          : s,
      ),
    );
  };

  const toggleDisabled = (secId: string) => {
    setList((prev) => prev.map((s) => (s.id === secId ? { ...s, disabled: !s.disabled } : s)));
  };

  async function saveSection(sec: EditorSectionItem) {
    setSavingId(sec.id);
    setSavedMsg(null);
    const res = await saveTemplateSectionDataAction({
      filename,
      sectionId: sec.id,
      disabled: sec.disabled,
      settings: sec.values,
      blocks: sec.blocks.map((b) => ({ id: b.id, settings: b.values })),
    });
    setSavingId(null);
    setSavedMsg({
      id: sec.id,
      ok: res.ok,
      text: res.ok ? res.message : res.error,
    });
  }

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div className="mb-2">
          {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      )}

      {list.map((sec, idx) => {
        const isOpen = openId === sec.id;
        return (
          <div key={sec.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50/70">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : sec.id)}
                className="flex flex-1 items-center gap-3 text-left"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {idx + 1}
                </span>
                <span className="font-semibold text-slate-800">{sec.name}</span>
                {sec.blocks.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {sec.blocks.length} items
                  </span>
                )}
                {sec.disabled && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    Hidden
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleDisabled(sec.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                title={sec.disabled ? "Show on storefront" : "Hide on storefront"}
              >
                {sec.disabled ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{sec.disabled ? "Hidden" : "Visible"}</span>
              </button>

              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : sec.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Toggle section"
              >
                <ChevronDown size={18} className={`transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
            </div>

            {isOpen && (
              <div className="space-y-5 border-t border-slate-100 p-5">
                {sec.fields.length > 0 && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {sec.fields.map((f) => (
                      <FieldControl
                        key={f.key}
                        field={f}
                        value={sec.values[f.key]}
                        onChange={(v) => updateSetting(sec.id, f.key, v)}
                      />
                    ))}
                  </div>
                )}

                {sec.blocks.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Section Items ({sec.blocks.length})
                    </p>
                    {sec.blocks.map((blk, bi) => (
                      <div key={blk.id} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                        <p className="text-xs font-semibold text-slate-600">
                          #{bi + 1} {blk.typeName}
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {blk.fields.map((bf) => (
                            <FieldControl
                              key={bf.key}
                              field={bf}
                              value={blk.values[bf.key]}
                              onChange={(v) => updateBlockSetting(sec.id, blk.id, bf.key, v)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div>
                    {savedMsg?.id === sec.id && (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${savedMsg.ok ? "text-emerald-700" : "text-rose-600"}`}>
                        {savedMsg.ok && <Check size={14} />}
                        {savedMsg.text}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSection(sec)}
                    disabled={savingId === sec.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {savingId === sec.id ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    <span>Save {sec.name}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

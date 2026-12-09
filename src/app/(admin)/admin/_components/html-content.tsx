"use client";

import { useState } from "react";
import { inputCls } from "./kit";

const EXAMPLE = `<h2>Heading</h2>
<p>Paragraph with <strong>bold</strong> text and a <a href="/collections/all">link</a>.</p>
<img src="https://…/image.jpg" alt="Describe the image" />
<table>
  <thead><tr><th>Device</th><th>Battery</th><th>Price</th></tr></thead>
  <tbody><tr><td>Example kit</td><td>1000 mAh</td><td>AED 99</td></tr></tbody>
</table>`;

/**
 * Raw HTML box for the "Page content" section, with a live preview.
 * Headings, paragraphs, lists, tables, images and links are styled on the shop like a clean document.
 */
export function HtmlContentField({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [tab, setTab] = useState<"html" | "preview">("html");
  const btn = (t: "html" | "preview", label: string) => (
    <button
      type="button"
      onClick={() => setTab(t)}
      className={`rounded-md px-3 py-1 text-xs font-semibold ${tab === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        {btn("html", "HTML")}
        {btn("preview", "Preview")}
        {!value.trim() && tab === "html" && (
          <button type="button" onClick={() => onChange(EXAMPLE)} className="ml-auto text-xs font-medium text-emerald-700 hover:underline">
            Insert example
          </button>
        )}
      </div>
      {tab === "html" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={16}
          spellCheck={false}
          placeholder="<h2>…</h2><p>…</p><table>…</table><img src=… alt=… />"
          className={`${inputCls} font-mono text-xs leading-relaxed`}
        />
      ) : value.trim() ? (
        <div
          className="max-h-[32rem] overflow-auto rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:font-bold [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg [&_p]:my-2 [&_table]:my-3 [&_table]:w-full [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-slate-50 [&_th]:p-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
          dangerouslySetInnerHTML={{ __html: value }}
        />
      ) : (
        <p className="rounded-lg border border-dashed border-slate-200 p-5 text-sm text-slate-400">Nothing to preview yet.</p>
      )}
      <p className="text-xs text-slate-500">
        Use h2, h3, p, ul, ol, table, img and a tags. Leave empty to hide the section on this page.
      </p>
    </div>
  );
}

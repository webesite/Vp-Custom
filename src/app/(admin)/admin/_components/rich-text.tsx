"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Code2, Eraser, Highlighter, ImagePlus, Indent, Italic, Link2, List, ListOrdered,
  Loader2, Maximize2, Minimize2, Minus, Outdent, Palette, Quote, Redo2, Strikethrough, Table, Underline, Undo2, Unlink,
} from "lucide-react";
import { uploadImage } from "./kit";

/* ------------------------------------------------------------------ */
/*  RichText — a Word / Google-Docs-style editor for owner content     */
/*  (product, collection, blog and page descriptions).                 */
/*                                                                     */
/*  Value is HTML (same trust level as Shopify's descriptionHtml: only  */
/*  the password-protected panel owner writes it; the storefront runs  */
/*  it through sanitizeHtml). Built on contentEditable + execCommand,  */
/*  no extra library. Pasted Word / Docs / web text is cleaned to       */
/*  plain semantic HTML (headings, lists, bold, links, tables, images). */
/* ------------------------------------------------------------------ */

const BLOCKS: { tag: string; label: string }[] = [
  { tag: "P", label: "Normal text" },
  { tag: "H2", label: "Heading 1" },
  { tag: "H3", label: "Heading 2" },
  { tag: "H4", label: "Heading 3" },
  { tag: "BLOCKQUOTE", label: "Quote" },
];

const COLORS = ["#111827", "#6b7280", "#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#0d9488", "#2563eb", "#7c3aed", "#db2777", "#065f46", "#92400e"];
const HIGHLIGHTS = ["#fef08a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#fed7aa", "transparent"];

const ALLOWED = new Set([
  "P", "BR", "H1", "H2", "H3", "H4", "H5", "H6", "STRONG", "B", "EM", "I", "U", "S", "STRIKE", "DEL", "SUB", "SUP", "SPAN", "MARK",
  "UL", "OL", "LI", "A", "IMG", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TD", "TH", "BLOCKQUOTE", "HR", "DIV", "CODE", "PRE",
]);

/** Clean pasted / loaded HTML: keep structure, drop Word/Docs junk, classes, fonts and most styles. */
function cleanHtml(html: string): string {
  if (typeof window === "undefined") return html;
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild as HTMLElement;
  const walk = (el: Element) => {
    for (const child of [...el.children]) {
      const tag = child.tagName;
      if (["SCRIPT", "STYLE", "META", "LINK", "TITLE", "XML", "O:P", "IFRAME", "OBJECT"].includes(tag)) {
        child.remove();
        continue;
      }
      walk(child);
      if (!ALLOWED.has(tag)) {
        // Unknown wrapper (FONT, SECTION, Google Docs B wrapper…): keep its content only.
        child.replaceWith(...child.childNodes);
        continue;
      }
      // Keep only safe attributes; keep text-align / color / background from styles.
      const keepStyle: string[] = [];
      const st = (child as HTMLElement).style;
      if (st?.textAlign && ["center", "right", "justify"].includes(st.textAlign)) keepStyle.push(`text-align:${st.textAlign}`);
      if (tag === "SPAN" || tag === "MARK") {
        if (st?.color) keepStyle.push(`color:${st.color}`);
        if (st?.backgroundColor && st.backgroundColor !== "transparent") keepStyle.push(`background-color:${st.backgroundColor}`);
        if (st?.fontWeight && (st.fontWeight === "bold" || Number(st.fontWeight) >= 600)) keepStyle.push("font-weight:700");
        if (st?.fontStyle === "italic") keepStyle.push("font-style:italic");
        if (st?.textDecoration?.includes("underline") || st?.textDecorationLine?.includes("underline")) keepStyle.push("text-decoration:underline");
      }
      for (const a of [...child.attributes]) {
        const n = a.name.toLowerCase();
        const ok =
          (tag === "A" && (n === "href" || n === "target" || n === "rel")) ||
          (tag === "IMG" && (n === "src" || n === "alt" || n === "width" || n === "height")) ||
          ((tag === "TD" || tag === "TH") && (n === "colspan" || n === "rowspan"));
        if (!ok) child.removeAttribute(a.name);
      }
      if (keepStyle.length) child.setAttribute("style", keepStyle.join(";"));
      // A span with nothing left to say is just text.
      if (tag === "SPAN" && !child.getAttribute("style")) child.replaceWith(...child.childNodes);
    }
  };
  walk(root);
  return root.innerHTML
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<p>(\s|&nbsp;|<br>)*<\/p>\s*){2,}/gi, "<p><br></p>")
    .trim();
}

function ToolBtn({
  title,
  icon: Icon,
  on,
  disabled,
  onClick,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number }>;
  on?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-md transition disabled:opacity-30 ${on ? "bg-violet-100 text-violet-700" : "text-slate-600 hover:bg-slate-100"}`}
    >
      <Icon size={16} />
    </button>
  );
}

function Sep() {
  return <span className="mx-0.5 h-6 w-px bg-slate-200" />;
}

export function RichText({
  value,
  onChange,
  placeholder,
  minHeight = 160,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [menu, setMenu] = useState<"" | "color" | "highlight" | "table" | "image">("");
  const [source, setSource] = useState(false);
  const [sourceText, setSourceText] = useState("");
  const [full, setFull] = useState(false);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [block, setBlock] = useState("P");
  const [inTable, setInTable] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imgUrl, setImgUrl] = useState("");
  const [counts, setCounts] = useState({ words: 0, chars: 0 });
  const [grid, setGrid] = useState({ r: 0, c: 0 });

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    onChange(el.innerHTML === "<br>" ? "" : el.innerHTML);
    const text = el.innerText || "";
    setCounts({ words: text.trim() ? text.trim().split(/\s+/).length : 0, chars: text.length });
  }, [onChange]);

  // Load external value (product load). Never clobber while typing.
  useEffect(() => {
    const el = ref.current;
    if (!el || source) return;
    if (document.activeElement === el) return;
    if (el.innerHTML !== (value || "")) el.innerHTML = value || "";
    const text = el.innerText || "";
    setCounts({ words: text.trim() ? text.trim().split(/\s+/).length : 0, chars: text.length });
  }, [value, source]);

  // Enter makes <p> paragraphs (browsers default to <div>).
  useEffect(() => {
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      /* old browser */
    }
  }, []);

  // Toolbar state follows the cursor.
  useEffect(() => {
    const update = () => {
      const el = ref.current;
      const sel = document.getSelection();
      if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
      const q = (c: string) => {
        try {
          return document.queryCommandState(c);
        } catch {
          return false;
        }
      };
      setActive({
        bold: q("bold"), italic: q("italic"), underline: q("underline"), strikeThrough: q("strikeThrough"),
        insertUnorderedList: q("insertUnorderedList"), insertOrderedList: q("insertOrderedList"),
        justifyLeft: q("justifyLeft"), justifyCenter: q("justifyCenter"), justifyRight: q("justifyRight"), justifyFull: q("justifyFull"),
      });
      let n: Node | null = sel.anchorNode;
      let b = "P";
      let table = false;
      while (n && n !== el) {
        if (n instanceof HTMLElement) {
          if (["H1", "H2", "H3", "H4", "BLOCKQUOTE"].includes(n.tagName) && b === "P") b = n.tagName === "H1" ? "H2" : n.tagName;
          if (n.tagName === "TABLE") table = true;
        }
        n = n.parentNode;
      }
      setBlock(b);
      setInTable(table);
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const saveSel = () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
  };
  const restoreSel = () => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const r = savedRange.current;
    if (r) {
      const sel = document.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  };

  const exec = (cmd: string, arg?: string) => {
    restoreSel();
    document.execCommand(cmd, false, arg);
    emit();
    saveSel();
  };

  const setBlockTag = (tag: string) => {
    // Toggling the current heading / quote goes back to normal text.
    exec("formatBlock", tag === block && tag !== "P" ? "<P>" : `<${tag}>`);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    setLinkOpen(false);
    if (!url) return;
    const href = /^(https?:\/\/|\/|mailto:|tel:)/i.test(url) ? url : `https://${url}`;
    restoreSel();
    const sel = document.getSelection();
    if (sel && sel.isCollapsed) document.execCommand("insertHTML", false, `<a href="${href.replace(/"/g, "&quot;")}">${url.replace(/</g, "&lt;")}</a>`);
    else document.execCommand("createLink", false, href);
    setLinkUrl("");
    emit();
  };

  const color = (c: string, kind: "color" | "highlight") => {
    restoreSel();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(kind === "color" ? "foreColor" : "hiliteColor", false, c);
    document.execCommand("styleWithCSS", false, "false");
    setMenu("");
    emit();
  };

  /** Insert a block (table, image…) BELOW the paragraph / list the cursor is in — never inside a list item or heading. */
  const insertBlock = (html: string, focusSelector?: string) => {
    const el = ref.current;
    if (!el) return;
    const r = savedRange.current;
    let anchor: Node | null = r && el.contains(r.startContainer) ? r.startContainer : null;
    while (anchor && anchor.parentNode !== el) anchor = anchor.parentNode;
    const tpl = document.createElement("template");
    tpl.innerHTML = html + "<p><br></p>";
    const nodes = [...tpl.content.childNodes];
    if (anchor) (anchor as ChildNode).after(...nodes);
    else el.append(...nodes);
    const target = focusSelector ? (nodes.find((n) => n instanceof HTMLElement) as HTMLElement | undefined)?.querySelector(focusSelector) : null;
    const place = (target as Node | null) ?? nodes[nodes.length - 1];
    const range = document.createRange();
    range.selectNodeContents(place);
    range.collapse(true);
    const sel = document.getSelection();
    el.focus();
    sel?.removeAllRanges();
    sel?.addRange(range);
    saveSel();
    emit();
  };

  const insertTable = (rows: number, cols: number) => {
    const cell = (h: boolean) => (h ? "<th>Heading</th>" : "<td><br></td>");
    const head = `<tr>${Array.from({ length: cols }, () => cell(true)).join("")}</tr>`;
    const body = Array.from({ length: rows - 1 }, () => `<tr>${Array.from({ length: cols }, () => cell(false)).join("")}</tr>`).join("");
    insertBlock(`<table><thead>${head}</thead><tbody>${body}</tbody></table>`, "td");
    setMenu("");
  };

  const tableAction = (what: "row" | "col" | "delRow" | "delCol" | "delTable") => {
    const sel = document.getSelection();
    let n: Node | null = sel?.anchorNode ?? null;
    let td: HTMLTableCellElement | null = null;
    while (n && n !== ref.current) {
      if (n instanceof HTMLTableCellElement) {
        td = n;
        break;
      }
      n = n.parentNode;
    }
    if (!td) return;
    const tr = td.parentElement as HTMLTableRowElement;
    const table = td.closest("table") as HTMLTableElement;
    const idx = td.cellIndex;
    if (what === "row") {
      const nr = tr.cloneNode(true) as HTMLTableRowElement;
      for (const c of [...nr.cells]) {
        const fresh = document.createElement("td");
        fresh.innerHTML = "<br>";
        c.replaceWith(fresh);
      }
      if (tr.parentElement?.tagName !== "THEAD") tr.after(nr);
      else if (table.tBodies[0]) table.tBodies[0].prepend(nr);
      else table.appendChild(nr);
    } else if (what === "col") {
      for (const row of [...table.rows]) {
        const isHead = row.parentElement?.tagName === "THEAD";
        const c = document.createElement(isHead ? "th" : "td");
        c.innerHTML = isHead ? "Heading" : "<br>";
        row.cells[idx]?.after(c);
      }
    } else if (what === "delRow") {
      if (table.rows.length > 1) tr.remove();
    } else if (what === "delCol") {
      if (tr.cells.length > 1) for (const row of [...table.rows]) row.cells[idx]?.remove();
    } else {
      table.remove();
    }
    emit();
  };

  async function onPickImage(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    try {
      const url = await uploadImage(f);
      insertBlock(`<p><img src="${url}" alt=""></p>`);
      setMenu("");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const toggleSource = () => {
    if (!source) {
      setSourceText(ref.current?.innerHTML || "");
      setSource(true);
    } else {
      const html = sourceText;
      setSource(false);
      onChange(html);
      requestAnimationFrame(() => {
        if (ref.current) ref.current.innerHTML = html;
        emit();
      });
    }
  };


  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/15 ${
        full ? "fixed inset-3 z-[60] flex flex-col shadow-2xl" : ""
      }`}
    >
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        <ToolBtn disabled={source} title="Undo (Ctrl+Z)" icon={Undo2} onClick={() => exec("undo")} />
        <ToolBtn disabled={source} title="Redo (Ctrl+Y)" icon={Redo2} onClick={() => exec("redo")} />
        <Sep />
        <select
          value={block}
          disabled={source}
          onMouseDown={saveSel}
          onChange={(e) => setBlockTag(e.target.value)}
          aria-label="Text style"
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none disabled:opacity-30"
        >
          {BLOCKS.map((b) => (
            <option key={b.tag} value={b.tag}>{b.label}</option>
          ))}
        </select>
        <Sep />
        <ToolBtn disabled={source} title="Bold (Ctrl+B)" icon={Bold} onClick={() => exec("bold")} on={active.bold} />
        <ToolBtn disabled={source} title="Italic (Ctrl+I)" icon={Italic} onClick={() => exec("italic")} on={active.italic} />
        <ToolBtn disabled={source} title="Underline (Ctrl+U)" icon={Underline} onClick={() => exec("underline")} on={active.underline} />
        <ToolBtn disabled={source} title="Strikethrough" icon={Strikethrough} onClick={() => exec("strikeThrough")} on={active.strikeThrough} />
        <span className="relative">
          <ToolBtn disabled={source} title="Text colour" icon={Palette} onClick={() => { saveSel(); setMenu(menu === "color" ? "" : "color"); }} on={menu === "color"} />
          {menu === "color" && (
            <span className="absolute left-0 top-9 z-20 grid w-40 grid-cols-6 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              {COLORS.map((c) => (
                <button key={c} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => color(c, "color")} className="h-5 w-5 rounded-full ring-1 ring-slate-200" style={{ background: c }} aria-label={`Colour ${c}`} />
              ))}
            </span>
          )}
        </span>
        <span className="relative">
          <ToolBtn disabled={source} title="Highlight" icon={Highlighter} onClick={() => { saveSel(); setMenu(menu === "highlight" ? "" : "highlight"); }} on={menu === "highlight"} />
          {menu === "highlight" && (
            <span className="absolute left-0 top-9 z-20 flex gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              {HIGHLIGHTS.map((c) => (
                <button key={c} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => color(c, "highlight")} className="grid h-5 w-5 place-items-center rounded ring-1 ring-slate-200 text-[9px] text-slate-400" style={{ background: c }} aria-label={c === "transparent" ? "No highlight" : `Highlight ${c}`}>
                  {c === "transparent" ? "✕" : ""}
                </button>
              ))}
            </span>
          )}
        </span>
        <Sep />
        <ToolBtn disabled={source} title="Bulleted list" icon={List} onClick={() => exec("insertUnorderedList")} on={active.insertUnorderedList} />
        <ToolBtn disabled={source} title="Numbered list" icon={ListOrdered} onClick={() => exec("insertOrderedList")} on={active.insertOrderedList} />
        <ToolBtn disabled={source} title="Decrease indent" icon={Outdent} onClick={() => exec("outdent")} />
        <ToolBtn disabled={source} title="Increase indent" icon={Indent} onClick={() => exec("indent")} />
        <Sep />
        <ToolBtn disabled={source} title="Align left" icon={AlignLeft} onClick={() => exec("justifyLeft")} on={active.justifyLeft} />
        <ToolBtn disabled={source} title="Align centre" icon={AlignCenter} onClick={() => exec("justifyCenter")} on={active.justifyCenter} />
        <ToolBtn disabled={source} title="Align right" icon={AlignRight} onClick={() => exec("justifyRight")} on={active.justifyRight} />
        <ToolBtn disabled={source} title="Justify" icon={AlignJustify} onClick={() => exec("justifyFull")} on={active.justifyFull} />
        <Sep />
        <ToolBtn disabled={source} title="Quote" icon={Quote} onClick={() => setBlockTag("BLOCKQUOTE")} on={block === "BLOCKQUOTE"} />
        <ToolBtn disabled={source} title="Link (Ctrl+K)" icon={Link2} onClick={() => { saveSel(); setLinkOpen((o) => !o); setLinkUrl(""); }} on={linkOpen} />
        <ToolBtn disabled={source} title="Remove link" icon={Unlink} onClick={() => exec("unlink")} />
        <span className="relative">
          <ToolBtn disabled={source} title="Image" icon={ImagePlus} onClick={() => { saveSel(); setMenu(menu === "image" ? "" : "image"); }} on={menu === "image"} />
          {menu === "image" && (
            <span className="absolute left-0 top-9 z-20 flex w-72 flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload from computer
              </button>
              <span className="flex gap-1">
                <input value={imgUrl} onChange={(e) => setImgUrl(e.target.value)} placeholder="…or paste an image link" className="h-8 flex-1 rounded-md border border-slate-200 px-2 text-xs outline-none" />
                <button type="button" onClick={() => { if (imgUrl.trim()) insertBlock(`<p><img src="${imgUrl.trim().replace(/"/g, "&quot;")}" alt=""></p>`); setImgUrl(""); setMenu(""); }} className="rounded-md bg-slate-900 px-2 text-xs font-semibold text-white">Add</button>
              </span>
            </span>
          )}
        </span>
        <span className="relative">
          <ToolBtn disabled={source} title="Table" icon={Table} onClick={() => { saveSel(); setMenu(menu === "table" ? "" : "table"); setGrid({ r: 0, c: 0 }); }} on={menu === "table" || inTable} />
          {menu === "table" && (
            <span className="absolute left-0 top-9 z-20 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <span className="grid grid-cols-6 gap-0.5" onMouseLeave={() => setGrid({ r: 0, c: 0 })}>
                {Array.from({ length: 36 }, (_, i) => {
                  const r = Math.floor(i / 6) + 1;
                  const c = (i % 6) + 1;
                  const on = r <= grid.r && c <= grid.c;
                  return (
                    <button
                      key={i}
                      type="button"
                      onMouseEnter={() => setGrid({ r, c })}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertTable(Math.max(2, r), c)}
                      className={`h-5 w-5 rounded-sm border ${on ? "border-violet-400 bg-violet-200" : "border-slate-200 bg-white"}`}
                      aria-label={`${r} by ${c} table`}
                    />
                  );
                })}
              </span>
              <span className="mt-1 block text-center text-[11px] text-slate-500">{grid.r ? `${Math.max(2, grid.r)} × ${grid.c}` : "Choose size"}</span>
            </span>
          )}
        </span>
        <ToolBtn disabled={source} title="Horizontal line" icon={Minus} onClick={() => exec("insertHorizontalRule")} />
        <ToolBtn disabled={source} title="Clear formatting" icon={Eraser} onClick={() => { exec("removeFormat"); exec("formatBlock", "<P>"); }} />
        <span className="flex-1" />
        <button
          type="button"
          onClick={toggleSource}
          title="Edit HTML"
          className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold ${source ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}
        >
          <Code2 size={15} /> HTML
        </button>
        <ToolBtn disabled={source} title={full ? "Exit full screen" : "Full screen"} icon={full ? Minimize2 : Maximize2} onClick={() => setFull((f) => !f)} />
      </div>

      {/* Link bar */}
      {linkOpen && !source && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-violet-50/60 px-3 py-2">
          <Link2 size={14} className="text-violet-600" />
          <input
            autoFocus
            className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2 text-sm outline-none focus:border-violet-400"
            placeholder="Paste a link, e.g. https://… or /collections/disposable-vape — select text first to link it"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") setLinkOpen(false);
            }}
          />
          <button type="button" className="rounded-md bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white" onClick={applyLink}>Insert link</button>
        </div>
      )}

      {/* Table tools (cursor inside a table) */}
      {inTable && !source && (
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs">
          <span className="mr-1 font-semibold text-slate-500">Table:</span>
          {([
            ["row", "+ Row"], ["col", "+ Column"], ["delRow", "− Row"], ["delCol", "− Column"], ["delTable", "Delete table"],
          ] as const).map(([k, l]) => (
            <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => tableAction(k)} className={`rounded-md px-2 py-1 font-semibold ring-1 ${k === "delTable" ? "text-rose-600 ring-rose-200 hover:bg-rose-50" : "text-slate-700 ring-slate-200 hover:bg-white"}`}>
              {l}
            </button>
          ))}
        </div>
      )}

      {/* Page */}
      {source ? (
        <textarea
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          spellCheck={false}
          className="block w-full flex-1 resize-y bg-slate-900 p-4 font-mono text-xs leading-relaxed text-emerald-200 outline-none"
          style={{ minHeight: full ? undefined : Math.max(minHeight, 240) }}
        />
      ) : (
        <div className={`${full ? "flex-1 overflow-y-auto bg-slate-100 p-6" : ""}`}>
          <div
            ref={ref}
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder || "Start writing…"}
            className={`vm-doc px-5 py-4 text-[15px] leading-relaxed text-slate-800 outline-none [&:empty:before]:pointer-events-none [&:empty:before]:text-slate-400 [&:empty:before]:content-[attr(data-placeholder)] ${
              full ? "mx-auto min-h-full max-w-3xl rounded-lg bg-white px-10 py-8 shadow-sm" : "resize-y overflow-y-auto"
            }`}
            style={full ? undefined : { minHeight, maxHeight: 640 }}
            onInput={emit}
            onKeyUp={saveSel}
            onMouseUp={saveSel}
            onBlur={saveSel}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                saveSel();
                setLinkOpen(true);
              }
            }}
            onPaste={(e) => {
              // A copied image (screenshot, "Copy image" in a browser): upload it and insert it.
              const pastedImg = Array.from(e.clipboardData.files || []).find((x) => x.type.startsWith("image/"));
              if (pastedImg) {
                e.preventDefault();
                saveSel();
                onPickImage(pastedImg);
                return;
              }
              const html = e.clipboardData.getData("text/html");
              if (!html) return; // plain text: let the browser paste it
              e.preventDefault();
              document.execCommand("insertHTML", false, cleanHtml(html));
              emit();
            }}
            onDrop={(e) => {
              const f = e.dataTransfer.files?.[0];
              if (f && f.type.startsWith("image/")) {
                e.preventDefault();
                saveSel();
                onPickImage(f);
              }
            }}
          />
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3 py-1 text-[11px] text-slate-400">
        <span>Paste from Word / Google Docs keeps headings, lists, bold, links and tables. To add an image: drag it in, paste it (Ctrl+V), or use the Image button.</span>
        <span>{counts.words} words · {counts.chars} characters</span>
      </div>

      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onPickImage(e.target.files?.[0]); e.target.value = ""; }} />

      {/* Document look inside the editor (scoped to .vm-doc). */}
      <style>{`
        .vm-doc h2{font-size:1.5rem;font-weight:700;margin:1.1em 0 .45em;line-height:1.25;color:#111827}
        .vm-doc h3{font-size:1.25rem;font-weight:700;margin:1em 0 .4em;color:#111827}
        .vm-doc h4{font-size:1.05rem;font-weight:700;margin:.9em 0 .35em;color:#111827}
        .vm-doc p{margin:.55em 0}
        .vm-doc ul{list-style:disc;padding-left:1.6em;margin:.55em 0}
        .vm-doc ol{list-style:decimal;padding-left:1.6em;margin:.55em 0}
        .vm-doc li{margin:.2em 0}
        .vm-doc blockquote{border-left:4px solid #a78bfa;background:#f5f3ff;padding:.6em 1em;margin:.8em 0;border-radius:0 .6em .6em 0;color:#4c1d95}
        .vm-doc a{color:#6d28d9;text-decoration:underline}
        .vm-doc img{max-width:100%;height:auto;border-radius:.6em;margin:.6em 0}
        .vm-doc hr{border:0;border-top:1px solid #e5e7eb;margin:1.2em 0}
        .vm-doc table{border-collapse:collapse;width:100%;margin:.8em 0;font-size:.92em}
        .vm-doc th,.vm-doc td{border:1px solid #d1d5db;padding:.45em .6em;vertical-align:top;min-width:3em}
        .vm-doc th{background:#f3f4f6;font-weight:700;text-align:left}
        .vm-doc b,.vm-doc strong{font-weight:700}
      `}</style>
    </div>
  );
}

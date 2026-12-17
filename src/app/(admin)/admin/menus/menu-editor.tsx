"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { Card } from "../_components/ui";
import { deleteMenuAction, saveMenuAction } from "../actions/content";

export interface MenuItemNode {
  title: string;
  url: string;
  items?: MenuItemNode[];
}

export interface AdminMenuData {
  handle: string;
  title: string;
  items: MenuItemNode[];
}

function serializeItems(items: MenuItemNode[]): string {
  const lines: string[] = [];
  for (const it of items) {
    lines.push(`${it.title} | ${it.url}`);
    for (const sub of it.items ?? []) {
      lines.push(`  ${sub.title} | ${sub.url}`);
      for (const sub2 of sub.items ?? []) {
        lines.push(`    ${sub2.title} | ${sub2.url}`);
      }
    }
  }
  return lines.join("\n");
}

function SingleMenuEditor({ menu }: { menu: AdminMenuData }) {
  const [title, setTitle] = useState(menu.title);
  const [items, setItems] = useState<MenuItemNode[]>(menu.items ?? []);
  const [confirmDel, setConfirmDel] = useState("");

  function moveTop(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setItems(copy);
  }

  function addTop() {
    setItems([...items, { title: "New link", url: "/", items: [] }]);
  }

  function addChild(idx: number) {
    setItems(items.map((it, i) => (i === idx ? { ...it, items: [...(it.items ?? []), { title: "Sub link", url: "/" }] } : it)));
  }

  function removeTop(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }

  function removeChild(pIdx: number, cIdx: number) {
    setItems(items.map((it, i) => (i === pIdx ? { ...it, items: (it.items ?? []).filter((_, j) => j !== cIdx) } : it)));
  }

  return (
    <Card
      title={`${menu.title} (${menu.handle})`}
      action={
        <button type="button" onClick={addTop} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
          <Plus size={13} /> Add link
        </button>
      }
    >
      <form action={saveMenuAction} className="space-y-4 p-5 text-sm">
        <input type="hidden" name="handle" value={menu.handle} />
        <input type="hidden" name="items" value={serializeItems(items)} />
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Menu title</label>
          <input type="text" name="title" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
        </div>

        <div className="space-y-2.5">
          {items.map((it, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={it.title}
                  onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))}
                  placeholder="Label"
                  className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                />
                <input
                  value={it.url}
                  onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)))}
                  placeholder="/collections/..."
                  className="min-w-[160px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                />
                <button type="button" onClick={() => moveTop(i, -1)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100" title="Move up">
                  <ArrowUp size={13} />
                </button>
                <button type="button" onClick={() => moveTop(i, 1)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100" title="Move down">
                  <ArrowDown size={13} />
                </button>
                <button type="button" onClick={() => addChild(i)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50">
                  + Sub
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const label = it.title || "this menu link";
                    const subCount = (it.items ?? []).length;
                    const extra = subCount ? ` and its ${subCount} sub-link${subCount === 1 ? "" : "s"}` : "";
                    if (!window.confirm(`Remove "${label}"${extra}?`)) return;
                    removeTop(i);
                  }}
                  className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                  title="Remove"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {(it.items ?? []).length > 0 && (
                <div className="ml-6 space-y-1.5 border-l-2 border-emerald-200 pl-3">
                  {(it.items ?? []).map((sub, j) => (
                    <div key={j} className="flex flex-wrap items-center gap-2">
                      <input
                        value={sub.title}
                        onChange={(e) =>
                          setItems(
                            items.map((x, k) =>
                              k === i ? { ...x, items: (x.items ?? []).map((s, m) => (m === j ? { ...s, title: e.target.value } : s)) } : x,
                            ),
                          )
                        }
                        placeholder="Sub-link label"
                        className="min-w-[120px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                      />
                      <input
                        value={sub.url}
                        onChange={(e) =>
                          setItems(
                            items.map((x, k) =>
                              k === i ? { ...x, items: (x.items ?? []).map((s, m) => (m === j ? { ...s, url: e.target.value } : s)) } : x,
                            ),
                          )
                        }
                        placeholder="/url"
                        className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Remove sub-link "${sub.title || "this item"}"?`)) return;
                          removeChild(i, j);
                        }}
                        className="rounded-lg border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
          <Save size={14} /> Save menu
        </button>
      </form>

      <details className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <summary className="cursor-pointer font-semibold">Delete menu</summary>
        <form action={deleteMenuAction} className="mt-2 flex items-center gap-2">
          <input type="hidden" name="handle" value={menu.handle} />
          <input
            type="text"
            name="confirm"
            value={confirmDel}
            onChange={(e) => setConfirmDel(e.target.value)}
            placeholder="Type DELETE"
            className="w-36 rounded-lg border border-slate-200 px-2.5 py-1"
          />
          <button type="submit" className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white">
            Delete
          </button>
        </form>
      </details>
    </Card>
  );
}

function NewMenuCard() {
  const [rows, setRows] = useState<{ title: string; url: string; isSub: boolean }[]>([
    { title: "", url: "", isSub: false },
  ]);
  const serializedItems = rows
    .filter((r) => r.title.trim())
    .map((r) => `${r.isSub ? "  " : ""}${r.title.trim()} | ${r.url.trim() || "/"}`)
    .join("\n");

  return (
    <Card title="Create new menu">
      <form action={saveMenuAction} className="space-y-3 p-5 text-sm">
        <input type="hidden" name="isNew" value="on" />
        <input type="hidden" name="items" value={serializedItems} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Menu Name</label>
            <input type="text" name="title" required placeholder="e.g. Footer Links" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Menu Key (optional)</label>
            <input type="text" name="handle" placeholder="Auto-generated from name" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
          </div>
        </div>
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600">Menu Links (optional)</label>
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-2">
              <input
                type="text"
                value={r.title}
                onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                placeholder="Link label (e.g. Shop)"
                className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                value={r.url}
                onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                placeholder="Link URL (e.g. /collections/all)"
                className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 px-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={r.isSub}
                  onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, isSub: e.target.checked } : x)))}
                  className="h-3.5 w-3.5 accent-emerald-600"
                />
                <span>Sub-link</span>
              </label>
              <button
                type="button"
                onClick={() => setRows((l) => (l.length > 1 ? l.filter((_, j) => j !== i) : [{ title: "", url: "", isSub: false }]))}
                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Remove link"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setRows((l) => [...l, { title: "", url: "", isSub: false }])}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <Plus size={14} /> Add link
          </button>
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
          <Plus size={14} /> Create menu
        </button>
      </form>
    </Card>
  );
}

export function MenuEditorClient({ menus }: { menus: AdminMenuData[] }) {
  return (
    <div className="space-y-6">
      {menus.map((m) => (
        <SingleMenuEditor key={m.handle} menu={m} />
      ))}

      <NewMenuCard />
    </div>
  );
}

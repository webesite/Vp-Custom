"use client";
import { useEffect, useRef, useState } from "react";

type Ref = { id: string; label: string; sub?: string };

/**
 * Product / collection / metaobject / file reference picker. Submits one hidden
 * `name` input per selected GID (order preserved; the server joins them).
 */
export function RefPicker({ name, kind, def, multiple, initial }: { name: string; kind: "product" | "collection" | "metaobject" | "file"; def?: string | null; multiple: boolean; initial: Ref[] }) {
  const [sel, setSel] = useState<Ref[]>(initial);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Ref[]>([]);
  const [err, setErr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    const ac = new AbortController();
    timer.current = setTimeout(async () => {
      try {
        const p = new URLSearchParams({ kind, q });
        if (def) p.set("def", def);
        const r = await fetch(`/api/admin/search?${p}`, { signal: ac.signal });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? r.statusText);
        setResults(j as Ref[]);
        setErr("");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErr((e as Error).message);
      }
    }, 250);
    return () => ac.abort();
  }, [q, open, kind, def]);

  const add = (r: Ref) => setSel((s) => (s.some((x) => x.id === r.id) ? s : multiple ? [...s, r] : [r]));
  const move = (i: number, d: -1 | 1) =>
    setSel((s) => {
      const n = [...s];
      const j = i + d;
      if (j < 0 || j >= n.length) return s;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  return (
    <div className="refs">
      <input type="hidden" name={name} value="" />
      {sel.map((r) => (
        <input key={r.id} type="hidden" name={name} value={r.id} />
      ))}
      {sel.length > 0 ? (
        <ul>
          {sel.map((r, i) => (
            <li key={r.id}>
              <span title={r.id}>{r.label}</span>
              {multiple && (
                <>
                  <button type="button" className="btn sm" onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                  <button type="button" className="btn sm" onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                </>
              )}
              <button type="button" className="btn sm danger" onClick={() => setSel((s) => s.filter((x) => x.id !== r.id))}>Remove</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted" style={{ margin: "0 0 6px" }}>Nothing selected.</p>
      )}
      {open ? (
        <>
          <input type="search" placeholder={`Search ${kind}s…`} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          {err && <p className="hint" style={{ color: "#b42318" }}>{err}</p>}
          <ul className="results">
            {results.map((r) => (
              <li key={r.id}>
                <span>
                  {r.label} {r.sub && <small className="muted">· {r.sub}</small>}
                </span>
                <button type="button" className="btn sm" disabled={sel.some((x) => x.id === r.id)} onClick={() => add(r)}>
                  {multiple ? "Add" : "Choose"}
                </button>
              </li>
            ))}
            {!results.length && !err && <li className="muted">No results</li>}
          </ul>
          <button type="button" className="btn sm" onClick={() => setOpen(false)}>Done</button>
        </>
      ) : (
        <button type="button" className="btn sm" onClick={() => setOpen(true)}>{multiple ? "Add…" : sel.length ? "Change…" : "Choose…"}</button>
      )}
    </div>
  );
}

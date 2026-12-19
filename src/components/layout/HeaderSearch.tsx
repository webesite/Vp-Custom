"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Hit = { url: string; title: string; type: string; image: string | null; price: string };

/** Search panel under the header bar: live results from /api/predictive-search, popular links while empty. */
export function HeaderSearch({ onClose, popular, inline = false }: { onClose: () => void; popular: { title: string; url: string }[]; inline?: boolean }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => input.current?.focus(), []);
  // inline (computer header bar): clicking anywhere outside the box closes it
  useEffect(() => {
    if (!inline) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [inline, onClose]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setHits([]);
      setBusy(false);
      return;
    }
    setBusy(true);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/predictive-search?q=${encodeURIComponent(term)}&limit=6`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d: { products?: Hit[] }) => setHits(d.products ?? []))
        .catch(() => {})
        .finally(() => setBusy(false));
    }, 180);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  const term = q.trim();
  const allUrl = `/collections/all?q=${encodeURIComponent(term)}`;

  return (
    <div ref={box} className={`vp-hd__search${inline ? " vp-hd__search--inline" : ""}`} role="search">
      <form
        className="vp-hd__search-field"
        action="/collections/all"
        onSubmit={(e) => {
          if (!term) e.preventDefault();
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m21 21-4.3-4.3" />
          <circle cx="11" cy="11" r="8" />
        </svg>
        <input
          ref={input}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search pod kits, brands…"
          aria-label="Search products"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="button" className="vp-hd__search-close" onClick={onClose} aria-label="Close search">
          {inline ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            "Cancel"
          )}
        </button>
      </form>

      {term.length < 2 ? (
        popular.length > 0 && (
          <div className="vp-hd__search-popular">
            <p className="vp-hd__cap">Popular brands</p>
            <div className="vp-hd__search-chips">
              {popular.map((l) => (
                <Link key={l.url} href={l.url} className="vp-hd__chip" onClick={onClose}>
                  {l.title}
                </Link>
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="vp-hd__search-results" aria-live="polite">
          {hits.length > 0 ? (
            <ul>
              {hits.map((h) => (
                <li key={h.url}>
                  <Link href={h.url} className="vp-hd__hit" onClick={onClose}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {h.image ? <img src={h.image} alt="" width={48} height={48} loading="lazy" /> : <span className="vp-hd__hit-ph" />}
                    <span className="vp-hd__hit-text">
                      <span className="vp-hd__hit-title">{h.title}</span>
                      <span className="vp-hd__hit-price">{h.price}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="vp-hd__search-empty">{busy ? "Searching…" : `No products found for “${term}”.`}</p>
          )}
          {hits.length > 0 && (
            <Link href={allUrl} className="vp-hd__search-all" onClick={onClose}>
              See all results for “{term}”
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

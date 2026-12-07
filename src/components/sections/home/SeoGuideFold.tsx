"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Folds a long guide; the full text stays in the HTML for search engines. Opens itself when a TOC link targets hidden text. */
export function SeoGuideFold({ children, more, less }: { children: ReactNode; more: string; less: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openForHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id && ref.current?.querySelector(`[id="${CSS.escape(id)}"]`)) {
        setOpen(true);
        requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    };
    openForHash();
    window.addEventListener("hashchange", openForHash);
    return () => window.removeEventListener("hashchange", openForHash);
  }, []);

  return (
    <div className="vp-seo__article">
      <div ref={ref} className={`vp-seo__fold${open ? " is-open" : ""}`}>
        {children}
      </div>
      <button
        type="button"
        className="vp-seo__more"
        aria-expanded={open}
        onClick={() => {
          if (open) ref.current?.parentElement?.scrollIntoView({ behavior: "smooth", block: "start" });
          setOpen((o) => !o);
        }}
      >
        {open ? less : more}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={open ? "is-up" : ""}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}

"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

type Props = {
  items: ReactNode[];
  /** class of the grid that holds the items (its CSS decides the number of columns) */
  className: string;
  as?: "div" | "ul";
  /** rows shown at first and added per click, counted in the grid's real columns */
  rows?: number;
  /** never show fewer than this many at first (e.g. 2 columns on phones) */
  min?: number;
  /** count used before the page has measured the grid (server render) */
  fallback?: number;
  label?: string;
  lessLabel?: string;
};

/**
 * A grid that shows a few rows, with a "Load more" button that reveals the next rows in place (no page change).
 * When everything is open the button becomes "Show less". New items fade in and keyboard focus moves to the first one.
 */
export function LoadMore({ items, className, as = "div", rows = 1, min = 1, fallback = 4, label = "Load more", lessLabel = "Show less" }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [per, setPer] = useState(Math.max(1, fallback));
  const [shown, setShown] = useState(Math.max(1, fallback));
  const [fromIdx, setFromIdx] = useState(-1);
  const id = useId();

  const opened = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cols = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
      setPer(Math.max(min, cols * rows));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows, min]);
  // until the shopper opens more, always show exactly the first rows
  useEffect(() => {
    if (!opened.current) setShown(per);
  }, [per]);

  useEffect(() => {
    if (fromIdx < 0) return;
    ref.current?.children[fromIdx]?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }, [fromIdx]);

  const left = items.length - shown;
  const Tag = as;
  const kids = items.slice(0, shown).map((item, i) => (
    <div key={i} className={fromIdx >= 0 && i >= fromIdx ? "vp-lm__new" : undefined} style={{ display: "contents", ["--d" as string]: `${Math.max(0, i - fromIdx) * 45}ms` }}>
      {item}
    </div>
  ));

  return (
    <>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Tag ref={ref as any} id={id} className={className}>
        {kids}
      </Tag>
      <p className="sr-only" aria-live="polite">{fromIdx >= 0 ? `Showing ${Math.min(shown, items.length)} of ${items.length}` : ""}</p>
      {items.length > per && (
        <div className="vp-lm">
          <button
            type="button"
            className="vp-lm__btn"
            aria-controls={id}
            aria-expanded={left <= 0}
            onClick={() => {
              if (left <= 0) {
                opened.current = false;
                setFromIdx(-1);
                setShown(per);
                ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                return;
              }
              opened.current = true;
              setFromIdx(shown);
              setShown((n) => n + per);
            }}
          >
            {left > 0 ? label : lessLabel}
            {left > 0 && <span className="vp-lm__n">+{Math.min(left, per)}</span>}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={left > 0 ? undefined : { transform: "rotate(180deg)" }}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}

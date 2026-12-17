"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Keyword → swatch, so "Aurora Blue" or "Carbon Fibre Grey" get a matching colour dot. */
const SWATCHES: [string[], string][] = [
  [["black", "carbon", "midnight", "knight", "space", "shadow", "cosmic", "obsidian", "onyx"], "#18181b"],
  [["white", "ivory", "pearl", "nacre", "crystal", "snow", "ice"], "#f4f4f5"],
  [["grey", "gray", "silver", "platinum", "metal", "mirror", "steel", "titanium", "gunmetal"], "linear-gradient(135deg,#e4e4e7,#a1a1aa)"],
  [["blue", "teal", "cyan", "navy", "sapphire", "abyss", "ocean", "aqua", "sky"], "#2563eb"],
  [["green", "mint", "moss", "forest", "celadon", "olive", "emerald", "jade", "lime"], "#16a34a"],
  [["red", "ruby", "crimson", "scarlet", "wine", "cherry"], "#dc2626"],
  [["pink", "rose", "candy", "blush", "magenta"], "#ec4899"],
  [["purple", "violet", "lilac", "lavender", "iris", "stardust", "grape"], "#8b5cf6"],
  [["orange", "coral", "sunset", "scorching", "flame", "amber"], "#f97316"],
  [["yellow", "lemon", "banana"], "#facc15"],
  [["gold", "golden", "champagne"], "linear-gradient(135deg,#fde68a,#ca8a04)"],
  [["brown", "mocha", "cocoa", "bronze", "leather", "wood", "coffee"], "#92400e"],
];
export function swatchOf(value: string): string | null {
  const words = value.toLowerCase().split(/[^a-z]+/);
  // the last colour word wins ("Black Gold" → gold, "Flowing Ice Blue" → blue)
  for (let i = words.length - 1; i >= 0; i--) for (const [keys, sw] of SWATCHES) if (keys.includes(words[i])) return sw;
  return null;
}

export type CardSelectItem = { value: string; soldOut?: boolean };

/** Card option picker: a tidy trigger + a floating list (rendered in <body> so sliders and cards don't clip it). */
export function CardSelect({
  name,
  value,
  items,
  placeholder,
  onChange,
  missing,
  colour,
  ariaLabel,
}: {
  name: string;
  value: string;
  items: CardSelectItem[];
  placeholder: string;
  onChange: (v: string) => void;
  missing?: boolean;
  /** Show colour dots. */
  colour?: boolean;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const [active, setActive] = useState(-1);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  const place = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const h = Math.min(items.length * 42 + 12, 280);
    const up = r.bottom + h + 8 > window.innerHeight && r.top > h + 8;
    setPos({ left: r.left, width: r.width, top: up ? r.top - h - 6 : r.bottom + 6, up });
  };
  useLayoutEffect(() => {
    if (open) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || list.current?.contains(t)) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && list.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);
  useEffect(() => {
    if (open) setActive(Math.max(0, items.findIndex((i) => i.value === value)));
  }, [open, items, value]);
  useEffect(() => {
    if (open && active >= 0) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    btn.current?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
    }
    if ((e.key === "Enter" || e.key === " ") && open && active >= 0) {
      e.preventDefault();
      choose(items[active].value);
    }
  };

  const sw = colour && value ? swatchOf(value) : null;
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`vp-cs${value ? "" : " is-empty"}${missing ? " is-missing" : ""}${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${ariaLabel}: ${value || placeholder}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKey}
      >
        {colour && <span className={`vp-cs__dot${sw ? "" : " is-none"}`} style={sw ? { background: sw } : undefined} aria-hidden="true" />}
        <span className="vp-cs__text">
          <small>{name}</small>
          <b>{value || placeholder}</b>
        </span>
        <svg className="vp-cs__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open &&
        pos &&
        createPortal(
          <ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={ariaLabel}
            className={`vp-cs__list${pos.up ? " is-up" : ""}`}
            style={{ left: pos.left, top: pos.top, width: Math.max(pos.width, 200) }}
          >
            {items.map((it, i) => {
              const s = colour ? swatchOf(it.value) : null;
              const sel = it.value === value;
              return (
                <li
                  key={it.value}
                  role="option"
                  aria-selected={sel}
                  aria-disabled={it.soldOut || undefined}
                  className={`vp-cs__item${sel ? " is-sel" : ""}${i === active ? " is-active" : ""}${it.soldOut ? " is-out" : ""}`}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => !it.soldOut && choose(it.value)}
                >
                  {colour && <span className={`vp-cs__dot${s ? "" : " is-none"}`} style={s ? { background: s } : undefined} aria-hidden="true" />}
                  <span className="vp-cs__name">{it.value}</span>
                  {it.soldOut ? (
                    <em>Sold out</em>
                  ) : (
                    sel && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}

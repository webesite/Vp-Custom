"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { formatMoney } from "@/lib/money-format";
import { SPEC_FILTERS, SPEC_VALUE_ORDER } from "@/lib/kit-specs";

export type BrowserItem = {
  id: string;
  url: string;
  handle: string;
  title: string;
  vendor: string;
  image: { url: string; width: number; height: number } | null;
  images?: string[];
  price: number;
  compare: number;
  available: boolean;
  variantId: string | null;
  /** Has flavours / nicotine to pick, so the card sends the customer to the product page. */
  needsChoice?: boolean;
  /** Options + variants picked on the card. */
  choice?: import("@/lib/data/products").CardChoice | null;
  strengths?: string[];
  /** Colour families, e.g. ["black", "blue"]. */
  colours: string[];
  /** Other variant options by name, e.g. { Flavour: ["Mint", "Mango"], "Nicotine Strength": ["20mg"] }. */
  options: Record<string, string[]>;
  rating: { avg: number; count: number } | null;
  /** Kit specs from the description, for sorting. */
  battery?: number | null;
  watts?: number | null;
};

export type BrowserLabels = {
  addToCart: string;
  soldOut: string;
  emptyHeading: string;
  emptyText: string;
  reset: string;
  /** Shop money format, e.g. "Dhs. {{amount}}". */
  moneyFormat: string;
  /** Admin → Settings → Collection page. */
  showColour: boolean;
  showBrand: boolean;
  showPrice: boolean;
  perPage: number;
  /** Sort id → label overrides; an empty label hides that sort. */
  sortLabels: Record<string, string>;
};

/** Variant options shown first, in this order: what vape buyers pick by. */
const OPTION_PRIORITY = [/flavou?r|taste/i, /strength|nicotine|mg/i, /quantity|pack|size|puff|capacity|ml/i];
/** Kit spec filters (vaping style, battery, power…) come first, then variant options. */
const optionRank = (name: string) => {
  if (/^(flavou?rs?|tastes?|colou?rs?)$/i.test(name)) return -100;
  const spec = (SPEC_FILTERS as readonly string[]).indexOf(name);
  if (spec >= 0) return spec - SPEC_FILTERS.length;
  const i = OPTION_PRIORITY.findIndex((r) => r.test(name));
  return i < 0 ? OPTION_PRIORITY.length : i;
};
const specRank = (v: string) => {
  const i = SPEC_VALUE_ORDER.indexOf(v);
  return i < 0 ? SPEC_VALUE_ORDER.length : i;
};

/** Colour families shown as swatches, in display order. */
export const COLOUR_FAMILIES: { id: string; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#18181b" },
  { id: "white", label: "White", swatch: "#f8fafc" },
  { id: "grey", label: "Silver & Grey", swatch: "linear-gradient(135deg,#e4e4e7,#a1a1aa)" },
  { id: "blue", label: "Blue", swatch: "#2563eb" },
  { id: "green", label: "Green", swatch: "#16a34a" },
  { id: "red", label: "Red", swatch: "#dc2626" },
  { id: "pink", label: "Pink", swatch: "#ec4899" },
  { id: "purple", label: "Purple", swatch: "#8b5cf6" },
  { id: "orange", label: "Orange", swatch: "#f97316" },
  { id: "yellow", label: "Yellow", swatch: "#facc15" },
  { id: "gold", label: "Gold", swatch: "linear-gradient(135deg,#fde68a,#ca8a04)" },
  { id: "brown", label: "Brown", swatch: "#92400e" },
];

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "discount", label: "Biggest saving" },
  { id: "battery", label: "Biggest battery" },
  { id: "power", label: "Most power" },
  { id: "az", label: "Name: A to Z" },
] as const;
type SortId = (typeof SORTS)[number]["id"];


type Filters = { q: string; brands: string[]; colours: string[]; opts: Record<string, string[]>; stock: boolean; sale: boolean; min: number | null; max: number | null };
const EMPTY: Filters = { q: "", brands: [], colours: [], opts: {}, stock: false, sale: false, min: null, max: null };
/** URL key for an option filter, e.g. "Nicotine Strength" → "opt.nicotine-strength". */
const optKey = (name: string) => `opt.${name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-")}`;
const OPT_SEP = "|";
const SHOW_VALUES = 8;
/** Variant choices shoppers pick by (flavour, colour): shown as chips above the other filters. */
const CHIP_OPTION = /^(flavou?rs?|tastes?|colou?rs?)$/i;
const SHOW_CHIPS = 6;
const byValue = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

function matches(p: BrowserItem, f: Filters, skip?: string) {
  if (f.q) {
    const hay = `${p.title} ${p.vendor}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  if (skip !== "brand" && f.brands.length && !f.brands.includes(p.vendor)) return false;
  if (skip !== "colour" && f.colours.length && !p.colours.some((c) => f.colours.includes(c))) return false;
  for (const [name, sel] of Object.entries(f.opts)) {
    if (skip === `opt:${name}` || !sel.length) continue;
    if (!(p.options[name] ?? []).some((v) => sel.includes(v))) return false;
  }
  if (f.stock && !p.available) return false;
  if (f.sale && !(p.compare > p.price)) return false;
  if (f.min != null && p.price < f.min) return false;
  if (f.max != null && p.price > f.max) return false;
  return true;
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const X = "M18 6 6 18M6 6l12 12";

export function CollectionBrowser({ products, labels }: { products: BrowserItem[]; labels: BrowserLabels }) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<SortId>("featured");
  const PAGE = labels.perPage > 0 ? labels.perPage : 12;
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [chipCount, setChipCount] = useState<Record<string, number>>({});
  // the URL is only written after it has been read, so a shared link is never wiped first
  const [hydrated, setHydrated] = useState(false);

  const closeRef = useRef<HTMLButtonElement>(null);

  const bounds = useMemo(() => {
    const prices = products.map((p) => p.price);
    const lo = prices.length ? Math.floor(Math.min(...prices) / 5) * 5 : 0;
    const hi = prices.length ? Math.ceil(Math.max(...prices) / 5) * 5 : 0;
    return { lo, hi };
  }, [products]);

  const optionNames = useMemo(() => {
    const uses = new Map<string, number>();
    for (const p of products) for (const name of Object.keys(p.options)) uses.set(name, (uses.get(name) ?? 0) + 1);
    return [...uses.keys()]
      .filter((name) => new Set(products.flatMap((p) => p.options[name] ?? [])).size > 1)
      .sort((a, b) => optionRank(a) - optionRank(b) || (uses.get(b) ?? 0) - (uses.get(a) ?? 0) || a.localeCompare(b));
  }, [products]);

  // read filters from the URL once (shareable links), then keep the URL in step
  useEffect(() => {
    if (hydrated) return;
    const sp = new URLSearchParams(window.location.search);
    const list = (k: string) => (sp.get(k) || "").split(",").filter(Boolean);
    const n = (k: string) => (sp.get(k) && Number.isFinite(Number(sp.get(k))) ? Number(sp.get(k)) : null);
    const opts: Record<string, string[]> = {};
    for (const name of optionNames) {
      const raw = sp.get(optKey(name));
      if (raw) opts[name] = raw.split(OPT_SEP).filter(Boolean);
    }
    setF({ q: sp.get("q") || "", brands: list("brand"), colours: list("colour"), opts, stock: sp.get("stock") === "1", sale: sp.get("sale") === "1", min: n("min"), max: n("max") });
    const s = sp.get("sort") as SortId | null;
    if (s && SORTS.some((x) => x.id === s)) setSort(s);
    setHydrated(true);
  }, [optionNames, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const sp = new URLSearchParams();
    if (f.q) sp.set("q", f.q);
    if (f.brands.length) sp.set("brand", f.brands.join(","));
    if (f.colours.length) sp.set("colour", f.colours.join(","));
    for (const [name, sel] of Object.entries(f.opts)) if (sel.length) sp.set(optKey(name), sel.join(OPT_SEP));
    if (f.min != null) sp.set("min", String(f.min));
    if (f.max != null) sp.set("max", String(f.max));
    if (f.stock) sp.set("stock", "1");
    if (f.sale) sp.set("sale", "1");
    if (sort !== "featured") sp.set("sort", sort);
    const qs = sp.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [f, sort, hydrated]);

  useEffect(() => setShown(PAGE), [f, sort, PAGE]);

  // mobile filter sheet: lock page scroll, close on Escape
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const results = useMemo(() => {
    const list = products.map((p, i) => ({ p, i })).filter(({ p }) => matches(p, f));
    const saving = (p: BrowserItem) => (p.compare > p.price ? p.compare - p.price : 0);
    list.sort((a, b) => {
      switch (sort) {
        case "price-asc": return a.p.price - b.p.price || a.i - b.i;
        case "price-desc": return b.p.price - a.p.price || a.i - b.i;
        case "discount": return saving(b.p) - saving(a.p) || a.i - b.i;
        case "battery": return (b.p.battery ?? -1) - (a.p.battery ?? -1) || a.i - b.i;
        case "power": return (b.p.watts ?? -1) - (a.p.watts ?? -1) || a.i - b.i;
        case "az": return a.p.title.localeCompare(b.p.title);
        default: return a.i - b.i;
      }
    });
    return list.map((x) => x.p);
  }, [products, f, sort]);

  const brandFacet = useMemo(() => {
    const all = [...new Set(products.map((p) => p.vendor).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const pool = products.filter((p) => matches(p, f, "brand"));
    return all.map((b) => ({ id: b, count: pool.filter((p) => p.vendor === b).length }));
  }, [products, f]);

  const colourFacet = useMemo(() => {
    const pool = products.filter((p) => matches(p, f, "colour"));
    const present = new Set(products.flatMap((p) => p.colours));
    return COLOUR_FAMILIES.filter((c) => present.has(c.id)).map((c) => ({ ...c, count: pool.filter((p) => p.colours.includes(c.id)).length }));
  }, [products, f]);

  const optionFacets = useMemo(
    () =>
      optionNames.map((name) => {
        const pool = products.filter((p) => matches(p, f, `opt:${name}`));
        const values = [...new Set(products.flatMap((p) => p.options[name] ?? []))].sort((a, b) => specRank(a) - specRank(b) || byValue(a, b));
        return { name, values: values.map((v) => ({ v, count: pool.filter((p) => (p.options[name] ?? []).includes(v)).length })) };
      }),
    [products, optionNames, f],
  );
  const toggleOpt = (name: string, v: string) =>
    setF((x) => ({ ...x, opts: { ...x.opts, [name]: toggle(x.opts[name] ?? [], v) } }));

  const saleCount = products.filter((p) => p.compare > p.price).length;
  const money = useCallback((n: number) => formatMoney(n, labels.moneyFormat), [labels.moneyFormat]);
  const lo = f.min ?? bounds.lo;
  const hi = f.max ?? bounds.hi;

  const chips: { key: string; label: string; clear: () => void }[] = [
    ...(f.q ? [{ key: "q", label: `“${f.q}”`, clear: () => setF((x) => ({ ...x, q: "" })) }] : []),
    ...f.brands.map((b) => ({ key: `b-${b}`, label: b, clear: () => setF((x) => ({ ...x, brands: x.brands.filter((y) => y !== b) })) })),
    ...f.colours.map((c) => ({ key: `c-${c}`, label: COLOUR_FAMILIES.find((x) => x.id === c)?.label ?? c, clear: () => setF((x) => ({ ...x, colours: x.colours.filter((y) => y !== c) })) })),
    ...Object.entries(f.opts).flatMap(([name, sel]) =>
      sel.map((v) => ({ key: `o-${name}-${v}`, label: `${name}: ${v}`, clear: () => toggleOpt(name, v) })),
    ),
    ...(f.min != null || f.max != null ? [{ key: "price", label: `${money(lo)} – ${money(hi)}`, clear: () => setF((x) => ({ ...x, min: null, max: null })) }] : []),
    ...(f.stock ? [{ key: "stock", label: "In stock", clear: () => setF((x) => ({ ...x, stock: false })) }] : []),
    ...(f.sale ? [{ key: "sale", label: "On sale", clear: () => setF((x) => ({ ...x, sale: false })) }] : []),
  ];
  const clearAll = () => setF(EMPTY);

  // one-tap shortcuts over the filters above; each shows only when it narrows the list
  const MTL = "MTL · tight, cigarette-like";
  const BIG = "2000 mAh+ · all day";
  const countOpt = (name: string, v: string) => products.filter((p) => (p.options[name] ?? []).includes(v)).length;
  const narrows = (n: number) => n > 0 && n < products.length;
  const quickPicks = [
    narrows(products.filter((p) => p.price <= 100).length) && {
      id: "under100", label: `Under ${money(100).replace(/\.00(?!\d)/, "")}`, active: f.max === 100 && f.min == null,
      onClick: () => setF((x) => (x.max === 100 && x.min == null ? { ...x, max: null } : { ...x, min: null, max: 100 })),
    },
    narrows(countOpt("Vaping style", MTL)) && {
      id: "mtl", label: "MTL · beginner friendly", active: (f.opts["Vaping style"] ?? []).includes(MTL),
      onClick: () => toggleOpt("Vaping style", MTL),
    },
    narrows(countOpt("Battery", BIG)) && {
      id: "battery", label: "2000 mAh+ battery", active: (f.opts.Battery ?? []).includes(BIG),
      onClick: () => toggleOpt("Battery", BIG),
    },
    narrows(saleCount) && {
      id: "sale", label: "On sale", active: f.sale,
      onClick: () => setF((x) => ({ ...x, sale: !x.sale })),
    },
    products.some((p) => p.battery) && products.length > 1 && {
      id: "sort-battery", label: "Biggest battery first", active: sort === "battery",
      onClick: () => setSort((x) => (x === "battery" ? "featured" : "battery")),
    },
  ].filter((x): x is { id: string; label: string; active: boolean; onClick: () => void } => Boolean(x));

  const filtersPanel = (
    <div className="vp-cb-filters">
      <div className="vp-cb-search">
        <Icon d="m21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" className="vp-cb-search__icon" />
        <input type="search" value={f.q} onChange={(e) => setF((x) => ({ ...x, q: e.target.value }))} placeholder="Search products" aria-label="Search products in this collection" />
      </div>

      <div className="vp-cb-group">
        <p className="vp-cb-group__title">Availability</p>
        <label className="vp-cb-switch">
          <input type="checkbox" checked={f.stock} onChange={(e) => setF((x) => ({ ...x, stock: e.target.checked }))} />
          <span className="vp-cb-switch__track" aria-hidden="true" />
          In stock only
        </label>
        {saleCount > 0 && (
          <label className="vp-cb-switch">
            <input type="checkbox" checked={f.sale} onChange={(e) => setF((x) => ({ ...x, sale: e.target.checked }))} />
            <span className="vp-cb-switch__track" aria-hidden="true" />
            On sale <span className="vp-cb-count">{saleCount}</span>
          </label>
        )}
      </div>

      {optionFacets.filter(({ name }) => CHIP_OPTION.test(name)).map(({ name, values }) => {
        const limit = chipCount[name] ?? SHOW_CHIPS;
        const sel = f.opts[name] ?? [];
        const list = values.filter((x, i) => i < limit || sel.includes(x.v));
        // fill the 2-column table: a long name takes a whole row, so add one more short name if a half row is left
        const cells = (xs: { v: string }[]) => xs.reduce((n, x) => n + (x.v.length > 15 ? 2 : 1), 0);
        for (const x of values) {
          if (cells(list) % 2 === 0) break;
          if (!list.includes(x) && x.v.length <= 15) list.push(x);
        }
        const hidden = values.length - list.length;
        const open = hidden <= 0;
        return (
          <details key={name} className="vp-cb-group vp-cb-group--chips" open>
            <summary className="vp-cb-group__title">{/^tastes?$/i.test(name) ? "Flavour" : name}</summary>
            <div className="vp-cb-chipset">
              {list.map(({ v, count }) => {
                const on = sel.includes(v);
                return (
                  <button key={v} type="button" className={`vp-cb-vchip${v.length > 15 ? " is-wide" : ""}${on ? " is-on" : ""}${count === 0 && !on ? " is-empty" : ""}`} aria-pressed={on} onClick={() => toggleOpt(name, v)} title={`${v} (${count})`}>
                    {v}
                  </button>
                );
              })}
            </div>
            {values.length > SHOW_CHIPS && (
              <button
                type="button"
                className="vp-cb-chipmore"
                aria-expanded={open}
                onClick={() => setChipCount((x) => ({ ...x, [name]: open ? SHOW_CHIPS : limit + 12 }))}
              >
                {open ? "Show less" : <>Show more <b>+{hidden}</b></>}
                <Icon d="m6 9 6 6 6-6" />
              </button>
            )}
          </details>
        );
      })}

      {optionFacets.filter(({ name }) => !CHIP_OPTION.test(name)).map(({ name, values }) => {
        const open = expanded.includes(name);
        const sel = f.opts[name] ?? [];
        // keep picked values visible even when the list is folded
        const list = open ? values : values.filter((x, i) => i < SHOW_VALUES || sel.includes(x.v));
        return (
          <details key={name} className="vp-cb-group" open>
            <summary className="vp-cb-group__title">{name}</summary>
            <ul className="vp-cb-list">
              {list.map(({ v, count }) => (
                <li key={v}>
                  <label className={`vp-cb-check${count === 0 && !sel.includes(v) ? " is-empty" : ""}`}>
                    <input type="checkbox" checked={sel.includes(v)} onChange={() => toggleOpt(name, v)} />
                    <span className="vp-cb-check__box" aria-hidden="true"><Icon d="M20 6 9 17l-5-5" /></span>
                    <span className="vp-cb-check__label">{v}</span>
                    <span className="vp-cb-count">{count}</span>
                  </label>
                </li>
              ))}
            </ul>
            {values.length > SHOW_VALUES && (
              <button type="button" className="vp-cb-link vp-cb-more-values" onClick={() => setExpanded((x) => toggle(x, name))}>
                {open ? "Show less" : `Show all ${values.length}`}
              </button>
            )}
          </details>
        );
      })}

      {labels.showBrand && brandFacet.length > 1 && (
        <details className="vp-cb-group" open>
          <summary className="vp-cb-group__title">Brand</summary>
          <ul className="vp-cb-list">
            {brandFacet.map((b) => (
              <li key={b.id}>
                <label className={`vp-cb-check${b.count === 0 && !f.brands.includes(b.id) ? " is-empty" : ""}`}>
                  <input type="checkbox" checked={f.brands.includes(b.id)} onChange={() => setF((x) => ({ ...x, brands: toggle(x.brands, b.id) }))} />
                  <span className="vp-cb-check__box" aria-hidden="true"><Icon d="M20 6 9 17l-5-5" /></span>
                  <span className="vp-cb-check__label">{b.id}</span>
                  <span className="vp-cb-count">{b.count}</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}

      {labels.showPrice && bounds.hi > bounds.lo && (
        <details className="vp-cb-group" open>
          <summary className="vp-cb-group__title">Price</summary>
          <div className="vp-cb-price">
            <div className="vp-cb-range" style={{ "--lo": `${((lo - bounds.lo) / (bounds.hi - bounds.lo)) * 100}%`, "--hi": `${((hi - bounds.lo) / (bounds.hi - bounds.lo)) * 100}%` } as React.CSSProperties}>
              <input type="range" min={bounds.lo} max={bounds.hi} step={5} value={lo} aria-label="Minimum price" onChange={(e) => { const v = Math.min(Number(e.target.value), hi); setF((x) => ({ ...x, min: v <= bounds.lo ? null : v })); }} />
              <input type="range" min={bounds.lo} max={bounds.hi} step={5} value={hi} aria-label="Maximum price" onChange={(e) => { const v = Math.max(Number(e.target.value), lo); setF((x) => ({ ...x, max: v >= bounds.hi ? null : v })); }} />
            </div>
            <div className="vp-cb-price__values">
              <span>{money(lo)}</span>
              <span>{money(hi)}</span>
            </div>
          </div>
        </details>
      )}

      {labels.showColour && colourFacet.length > 0 && (
        <details className="vp-cb-group" open>
          <summary className="vp-cb-group__title">Colour</summary>
          <div className="vp-cb-swatches">
            {colourFacet.map((c) => {
              const on = f.colours.includes(c.id);
              return (
                <button key={c.id} type="button" className={`vp-cb-swatch${on ? " is-on" : ""}${c.count === 0 && !on ? " is-empty" : ""}`} aria-pressed={on} onClick={() => setF((x) => ({ ...x, colours: toggle(x.colours, c.id) }))} title={`${c.label} (${c.count})`}>
                  <span className="vp-cb-swatch__dot" style={{ background: c.swatch }} />
                  <span className="vp-cb-swatch__label">{c.label}</span>
                </button>
              );
            })}
          </div>
        </details>
      )}

    </div>
  );

  const visible = results.slice(0, shown);

  return (
    <div className="vp-cb">
      <aside className="vp-cb__aside" aria-label="Filters">
        <div className="vp-cb__aside-head">
          <span>Filters</span>
          {chips.length > 0 && <button type="button" onClick={clearAll} className="vp-cb-link">Clear all</button>}
        </div>
        {filtersPanel}
      </aside>

      <div className="vp-cb__main">
        {quickPicks.length > 0 && (
          <div className="vp-cb-quick" role="group" aria-label="Quick picks">
            {quickPicks.map((q) => (
              <button key={q.id} type="button" className={`vp-cb-quick__chip${q.active ? " is-active" : ""}`} aria-pressed={q.active} onClick={q.onClick}>
                {q.label}
              </button>
            ))}
          </div>
        )}
        <div className="vp-cb-toolbar">
          <button type="button" className="vp-cb-toolbar__filters" onClick={() => setDrawer(true)}>
            <Icon d="M3 6h18M7 12h10M10 18h4" />
            Filters
            {chips.length > 0 && <span className="vp-cb-badge">{chips.length}</span>}
          </button>
          <div className="vp-cb-view" role="group" aria-label="Layout">
            <button type="button" className={`vp-cb-view__btn${view === "grid" ? " is-active" : ""}`} aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                {[4, 10, 16].flatMap((y) => [4, 10, 16].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4.4" height="4.4" rx="1" />))}
              </svg>
            </button>
            <button type="button" className={`vp-cb-view__btn${view === "list" ? " is-active" : ""}`} aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                {[4.5, 10.5, 16.5].map((y) => (
                  <g key={y}><rect x="3" y={y} width="4" height="3.4" rx="1" /><rect x="9" y={y} width="12" height="3.4" rx="1" /></g>
                ))}
              </svg>
            </button>
          </div>
          <p className="vp-cb-toolbar__count" aria-live="polite">
            <strong>{results.length}</strong> {results.length === 1 ? "product" : "products"}
          </p>
          <label className="vp-cb-sort">
            <span>Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
              {SORTS.filter((s) => labels.sortLabels[s.id] !== "").map((s) => <option key={s.id} value={s.id}>{labels.sortLabels[s.id] || s.label}</option>)}
            </select>
            <Icon d="m6 9 6 6 6-6" className="vp-cb-sort__chev" />
          </label>
        </div>

        {chips.length > 0 && (
          <div className="vp-cb-chips">
            {chips.map((c) => (
              <button key={c.key} type="button" className="vp-cb-chip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                {c.label}
                <Icon d={X} />
              </button>
            ))}
            <button type="button" className="vp-cb-link" onClick={clearAll}>Clear all</button>
          </div>
        )}

        {visible.length > 0 ? (
          <>
            <div className={`vp-cb__grid${view === "list" ? " is-list" : ""}`}>
              {visible.map((p, i) => {
                const fams = labels.showColour ? COLOUR_FAMILIES.filter((c) => p.colours.includes(c.id)) : [];
                return (
                  <ProductCard
                    key={p.id}
                    p={{ url: p.url, handle: p.handle, title: p.title, vendor: p.vendor, image: p.image, images: p.images, price: p.price, compare: p.compare, available: p.available, variantId: p.variantId, needsChoice: p.needsChoice, rating: p.rating, choice: p.choice, strengths: p.strengths }}
                    money={money}
                    index={i}
                    eager={i < 6}
                    sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 340px"
                    addLabel={labels.addToCart}
                    chooseLabel="Select Options"
                    soldOutLabel={labels.soldOut}
                    extra={
                      fams.length > 0 ? (
                        <div className="vp-cb-card__dots" aria-label={`${fams.length} colour ${fams.length === 1 ? "option" : "options"}`}>
                          {fams.slice(0, 6).map((c) => <span key={c.id} style={{ background: c.swatch }} title={c.label} />)}
                          {fams.length > 6 && <em>+{fams.length - 6}</em>}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>

            {results.length > PAGE && (
              <div className="vp-cb-more">
                <p>Showing {visible.length} of {results.length}</p>
                <div className="vp-cb-more__bar"><span style={{ width: `${(visible.length / results.length) * 100}%` }} /></div>
                {shown < results.length && (
                  <button type="button" className="vp-cb-more__btn" onClick={() => setShown((n) => n + PAGE)}>Load more</button>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="vp-cb-empty">
            <Icon d="m21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" />
            <h3>{labels.emptyHeading || "No products match"}</h3>
            <p>{labels.emptyText || "Try removing a filter or two."}</p>
            <button type="button" className="vp-cb-more__btn" onClick={clearAll}>{labels.reset || "Clear filters"}</button>
          </div>
        )}
      </div>

      {drawer && (
        <div className="vp-cb-sheet" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" className="vp-cb-sheet__backdrop" aria-label="Close filters" onClick={() => setDrawer(false)} />
          <div className="vp-cb-sheet__panel">
            <div className="vp-cb-sheet__head">
              <span>Filters</span>
              <button ref={closeRef} type="button" className="vp-cb-sheet__close" onClick={() => setDrawer(false)} aria-label="Close filters"><Icon d={X} /></button>
            </div>
            <div className="vp-cb-sheet__body">{filtersPanel}</div>
            <div className="vp-cb-sheet__foot">
              <button type="button" className="vp-cb-link" onClick={clearAll} disabled={!chips.length}>Clear all</button>
              <button type="button" className="vp-cb-sheet__apply" onClick={() => setDrawer(false)}>Show {results.length} {results.length === 1 ? "product" : "products"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

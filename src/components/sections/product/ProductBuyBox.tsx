"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { specIconSvg } from "@/lib/spec-icons";
import { useCart, type AddLine } from "@/components/cart/CartContext";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
import type { SpecCard } from "@/lib/kit-specs";
import { WishlistButton } from "@/components/wishlist/WishlistContext";
import { QuickView, type QuickViewProduct } from "./QuickView";



export type BuyBoxVariant = {
  id: string;
  title: string;
  price: number;
  compareAtPrice: number;
  available: boolean;
  quantity: number | null;
  options: string[];
  image: string | null;
};
export type BuyBoxAddon = { variantId: string; title: string; price: number; image: string | null };
export type BuyBoxBadge = { icon: string; title: string; sub: string };
export type BuyBoxFlavour = { name: string; color: string; image: string; inStock: boolean };

type DropItem = { value: string; label: string; dot?: string | null; image?: string; disabled?: boolean; note?: string };

/** Accessible custom dropdown (button + listbox) so each choice can show a colour dot or picture. */
export function Dropdown({ id, items, value, onChange, placeholder, invalid }: { id: string; items: DropItem[]; value: string; onChange: (v: string) => void; placeholder: string; invalid?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const cur = items.find((i) => i.value === value);

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const openList = () => {
    setActive(Math.max(0, items.findIndex((i) => i.value === value)));
    setOpen(true);
  };
  const choose = (i: number) => {
    const it = items[i];
    if (!it || it.disabled) return;
    onChange(it.value);
    setOpen(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
  };

  return (
    <div className={`vp-dd${open ? " is-open" : ""}${invalid ? " is-invalid" : ""}`} ref={root}>
      <button type="button" id={id} className="vp-dd__btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onKey}>
        {cur ? (
          <span className="vp-dd__cur">
            {cur.image ? <img src={cur.image} alt="" /> : cur.dot ? <i style={{ background: cur.dot }} /> : null}
            {cur.label}
          </span>
        ) : (
          <span className="vp-dd__ph">{placeholder}</span>
        )}
        <Svg d="m6 9 6 6 6-6" className="vp-dd__chev" />
      </button>
      {open && (
        <ul className="vp-dd__list" role="listbox" ref={list} aria-labelledby={id} tabIndex={-1}>
          {items.map((it, i) => (
            <li
              key={it.value}
              role="option"
              data-i={i}
              aria-selected={it.value === value}
              aria-disabled={it.disabled || undefined}
              className={`vp-dd__opt${i === active ? " is-active" : ""}${it.value === value ? " is-on" : ""}${it.disabled ? " is-off" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {it.image ? <img src={it.image} alt="" /> : it.dot ? <i style={{ background: it.dot }} /> : null}
              <span>{it.label}</span>
              {it.note && <small>{it.note}</small>}
              {it.value === value && <Svg d="M20 6 9 17l-5-5" className="vp-dd__tick" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type BuyBoxTogether = { handle: string; url: string; title: string; price: number; image: string | null; variantId: string | null; quick: QuickViewProduct | null };

export type BuyBoxProps = {
  handle: string;
  crumbs: { label: string; url: string }[];
  /** First lines of the description (before the spec lines). */
  intro: string;
  /** "Frequently bought together": matching pods / coils or other kits, each with a quick add button. */
  together: BuyBoxTogether[];
  /** Heading of that box (Admin → Settings → Product page). */
  togetherTitle?: string;
  title: string;
  vendor: string;
  vendorUrl: string | null;
  badge: string;
  subtitle: string;
  shortDesc: string;
  rating: { avg: number; count: number } | null;
  gallery: { url: string; alt: string; width: number; height: number }[];
  /** `hidden` options are picked automatically (first in-stock variant) and not shown. */
  options: { name: string; values: string[]; hidden?: boolean }[];
  variants: BuyBoxVariant[];
  initialVariantId: string | null;
  specs: { label: string; value: string; icon?: string }[];
  /** Key specs read from the description; shown as cards in place of the short description. */
  specCards: SpecCard[];
  addons: BuyBoxAddon[];
  addonsHeading: string;
  /** Flavours linked to this product (admin → Flavours + product editor), chosen from a dropdown. */
  flavours: BuyBoxFlavour[];
  /** Nicotine strengths set on the product (admin product editor). */
  strengths: string[];
  badges: BuyBoxBadge[];
  moneyFormat: string;
  labels: { add: string; buy: string; soldOut: string; deliveryNote: string; vatNote: string };
  lowStockAt: number;
  whatsapp: string;
  pageUrl: string;
};

/* small inline icon set for admin trust badges (by lucide-style name) */
const ICONS: Record<string, string> = {
  truck: "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2m10 0H9m10 0h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14M7 18a2 2 0 1 0 0 .01M17 18a2 2 0 1 0 0 .01",
  shield: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4",
  return: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5",
  clock: "M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
  card: "M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20",
  cash: "M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  headset: "M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3",
  check: "M20 6 9 17l-5-5",
};
function iconFor(name: string) {
  const n = name.toLowerCase();
  if (/truck|ship|deliver/.test(n)) return ICONS.truck;
  if (/shield|badge|authentic|lock|secure/.test(n)) return ICONS.shield;
  if (/rotate|return|refund|undo/.test(n)) return ICONS.return;
  if (/clock|time|fast|zap/.test(n)) return ICONS.clock;
  if (/credit|card|wallet/.test(n)) return ICONS.card;
  if (/cash|banknote|coin|money/.test(n)) return ICONS.cash;
  if (/head|support|phone|chat|message/.test(n)) return ICONS.headset;
  return ICONS.check;
}
const Svg = ({ d, className = "" }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const WA_PATH =
  "M.057 24l1.687-6.163A11.867 11.867 0 0 1 .157 11.892C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z";

/** Words in a colour value → swatch colour, so colour pills get a dot. */
const SWATCH: [RegExp, string][] = [
  [/black|carbon|midnight|knight|shadow/i, "#18181b"],
  [/white|ivory|pearl/i, "#f4f4f5"],
  [/silver|grey|gray|metal|platinum/i, "#a1a1aa"],
  [/blue|teal|navy|cyan|sapphire/i, "#2563eb"],
  [/green|mint|forest|moss/i, "#16a34a"],
  [/red|ruby/i, "#dc2626"],
  [/pink|rose/i, "#ec4899"],
  [/purple|violet|lilac|lavender/i, "#8b5cf6"],
  [/orange|coral/i, "#f97316"],
  [/yellow|lemon/i, "#facc15"],
  [/gold|champagne|amber/i, "#ca8a04"],
  [/brown|mocha|bronze|cocoa/i, "#92400e"],
];
/** Icons for the key spec cards. */
const SHARE = {
  fb: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z",
  x: "M4 4l16 16M20 4 4 20",
  wa: "M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21",
  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
};
const HEART_D = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z";
const BAG_D = "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0";
const isColourOption = (name: string) => /^colou?rs?$/i.test(name.trim());
/** Long lists and flavours use a dropdown; short lists stay as buttons. */
// every variant option (colour, flavour, quantity, …) is a dropdown
const asDropdown = (_name: string, _count: number) => true;
export const swatchOf = (v: string) => SWATCH.find(([r]) => r.test(v))?.[1] ?? null;

export function ProductBuyBox(p: BuyBoxProps) {
  const { add } = useCart();
  const money = (n: number) => formatMoney(n, p.moneyFormat);

  const initial = p.variants.find((v) => v.id === p.initialVariantId) ?? p.variants.find((v) => v.available) ?? p.variants[0] ?? null;
  // nothing is pre-selected: the customer picks each option (hidden or single-value options are filled in)
  const [picked, setPicked] = useState<string[]>(() =>
    p.options.map((o, i) => (o.hidden || o.values.length === 1 ? initial?.options[i] ?? o.values[0] ?? "" : "")),
  );
  const [qty, setQty] = useState(1);
  const [addons, setAddons] = useState<string[]>([]);
  const [busy, setBusy] = useState<"add" | "buy" | null>(null);
  const [done, setDone] = useState(false);
  const [needPick, setNeedPick] = useState(false);
  const [flavour, setFlavour] = useState(p.flavours.length === 1 && p.flavours[0].inStock ? p.flavours[0].name : "");
  const [strength, setStrength] = useState(p.strengths.length === 1 ? p.strengths[0] : "");
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const [quick, setQuick] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qv, setQv] = useState<QuickViewProduct | null>(null);
  const quickAdd = async (variantId: string) => {
    if (quick) return;
    setQuick(variantId);
    try {
      await add([{ merchandiseId: variantId, quantity: 1 }], true);
    } finally {
      setQuick(null);
    }
  };
  const buyRef = useRef<HTMLDivElement>(null);
  // thumbnail slider: arrows only when the thumbnails don't all fit
  const thumbsRef = useRef<HTMLDivElement>(null);
  const [thumbEdge, setThumbEdge] = useState({ more: false, start: true, end: false });
  const checkThumbs = () => {
    const el = thumbsRef.current;
    if (!el) return;
    const more = el.scrollWidth > el.clientWidth + 2;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setThumbEdge((p) => (p.more === more && p.start === start && p.end === end ? p : { more, start, end }));
  };
  useEffect(() => {
    checkThumbs();
    window.addEventListener("resize", checkThumbs);
    return () => window.removeEventListener("resize", checkThumbs);
  }, []);
  // keep the selected thumbnail visible (scrolls the row only, never the page)
  useEffect(() => {
    const el = thumbsRef.current;
    const t = el?.children[slide] as HTMLElement | undefined;
    if (!el || !t) return;
    if (t.offsetLeft < el.scrollLeft) el.scrollTo({ left: t.offsetLeft - 4, behavior: "smooth" });
    else if (t.offsetLeft + t.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollTo({ left: t.offsetLeft + t.offsetWidth - el.clientWidth + 4, behavior: "smooth" });
  }, [slide]);

  const variant = useMemo(
    () => (p.options.length ? p.variants.find((v) => p.options.every((_, i) => v.options[i] === picked[i])) ?? null : initial),
    [p.variants, p.options, picked, initial],
  );

  // gallery: product images, with variant images moved in when they are not already there
  const images = useMemo(() => {
    const list = [...p.gallery];
    for (const v of p.variants) if (v.image && !list.some((g) => g.url === v.image)) list.push({ url: v.image, alt: v.title, width: 0, height: 0 });
    return list;
  }, [p.gallery, p.variants]);
  useEffect(() => {
    if (!variant?.image) return;
    const i = images.findIndex((g) => g.url === variant.image);
    if (i >= 0) setSlide(i);
  }, [variant, images]);

  // the mobile bar shows once the main buttons scroll out of view
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setSlide((s) => (s + 1) % images.length);
      if (e.key === "ArrowLeft") setSlide((s) => (s - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [zoom, images.length]);

  /** Is `value` at option `idx` buyable together with the other picks? */
  const valueState = (idx: number, value: string) => {
    const matches = p.variants.filter((v) => v.options[idx] === value && p.options.every((_, j) => j === idx || !picked[j] || v.options[j] === picked[j]));
    if (!matches.length) return "none" as const;
    return matches.some((v) => v.available) ? ("ok" as const) : ("soldout" as const);
  };
  const pick = (idx: number, value: string) => {
    setNeedPick(false);
    setDone(false);
    setPicked((cur) => {
      const next = [...cur];
      next[idx] = value;
      // if that combination does not exist, jump to the closest one that does
      if (!p.variants.some((v) => p.options.every((_, j) => v.options[j] === next[j]))) {
        const alt = p.variants.find((v) => v.options[idx] === value && v.available) ?? p.variants.find((v) => v.options[idx] === value);
        if (alt) return [...alt.options];
      }
      return next;
    });
  };

  // before a choice is made, show the starting price
  const shown = variant ?? initial;
  const price = shown?.price ?? 0;
  const compare = shown && shown.compareAtPrice > price ? shown.compareAtPrice : 0;
  const pct = compare ? Math.round(((compare - price) * 100) / compare) : 0;
  const addonTotal = p.addons.filter((a) => addons.includes(a.variantId)).reduce((s, a) => s + a.price, 0);
  const total = (price + addonTotal) * qty;
  const available = Boolean(variant?.available);
  const stockLeft = variant?.quantity ?? null;
  const maxQty = stockLeft != null && stockLeft > 0 ? Math.min(stockLeft, 20) : 20;
  const low = available && stockLeft != null && p.lowStockAt > 0 && stockLeft <= p.lowStockAt;
  const selectionText = [...p.options.map((o, i) => (o.hidden ? "" : picked[i])), flavour, strength].filter(Boolean).join(" / ");

  useEffect(() => setQty((q) => Math.min(q, maxQty)), [maxQty]);

  const missing = [
    ...p.options.filter((o, i) => !o.hidden && !picked[i]).map((o) => o.name.toLowerCase()),
    ...(p.flavours.length && !flavour ? ["flavour"] : []),
    ...(p.strengths.length && !strength ? ["nicotine strength"] : []),
  ];
  // a click on a locked button takes the customer straight to the first choice still to make, list opened
  const firstMissingId = (() => {
    const i = p.options.findIndex((o, j) => !o.hidden && !picked[j]);
    if (i >= 0) return `opt-${i}`;
    if (p.flavours.length && !flavour) return "opt-flavour";
    return null;
  })();
  // admin key specs win; otherwise the specs the description states
  const keyRows = p.specs.length
    ? p.specs.map((x, i) => ({ key: `a${i}`, label: x.label, value: x.value, icon: x.icon }))
    : p.specCards.map((c) => ({ key: c.key, label: c.label, value: c.value, icon: c.key === "power" ? "power" : c.key }));
  const locked = missing.length > 0;
  function openFirstMissing() {
    const el = firstMissingId ? document.getElementById(firstMissingId) : null;
    if (!el) {
      buyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      if (el.getAttribute("aria-expanded") !== "true") el.click();
      el.focus({ preventScroll: true });
    }, 380);
  }
  async function submit(mode: "add" | "buy") {
    if (!variant || missing.length) {
      setNeedPick(true);
      openFirstMissing();
      return;
    }
    if (!available || busy) return;
    setBusy(mode);
    const lines: AddLine[] = [
      {
        merchandiseId: variant.id,
        quantity: qty,
        attributes: [
          ...(flavour ? [{ key: "Flavour", value: flavour }] : []),
          ...(strength ? [{ key: "Nicotine", value: strength }] : []),
        ],
      },
      ...p.addons.filter((a) => addons.includes(a.variantId)).map((a) => ({ merchandiseId: a.variantId, quantity: qty })),
    ];
    try {
      await add(lines, mode === "add");
      if (mode === "buy") window.location.href = "/checkout";
      else {
        setDone(true);
        setTimeout(() => setDone(false), 2500);
      }
    } catch {
      window.location.href = "/cart";
    } finally {
      setBusy(null);
    }
  }

  const waText = encodeURIComponent(`Hi, I'd like to order:\n${p.title}${selectionText ? ` (${selectionText})` : ""} x ${qty}\n${p.pageUrl}`);
  const current = images[slide] ?? images[0];
  // price range across in-stock variants (e.g. 1 pc vs box of 10), shown until there is a single price
  const prices = p.variants.map((v) => v.price).filter((n) => n > 0);
  const lo = prices.length ? Math.min(...prices) : 0;
  const hi = prices.length ? Math.max(...prices) : 0;
  const priceRange = hi > lo ? `${money(lo)} – ${money(hi)}` : null;
  const shareUrl = p.pageUrl;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  // delivery / payment perks: under the photo on desktop, under the buttons on phones
  const badgeList = (where: string) =>
    p.badges.length > 0 && (
      <ul className={`vp-pd__badges ${where}`}>
        {p.badges.map((b, i) => (
          <li key={i}>
            <span className="vp-pd__badge-icon"><Svg d={iconFor(b.icon || b.title)} /></span>
            <span>
              <b>{b.title}</b>
              {b.sub && <small>{b.sub}</small>}
            </span>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="vp-pd__grid">
      {/* ---------- gallery ---------- */}
      <div className="vp-pd__gallery">
        <div className="vp-pd__stage">
          {p.variants.length > 0 && (p.variants.every((v) => !v.available) || (!!variant && !available)) ? (
            <span className="vp-pd__sale is-soldout">Out of Stock</span>
          ) : pct > 0 ? (
            <span className="vp-pd__sale">-{pct}%</span>
          ) : null}
          {current ? (
            <button type="button" className="vp-pd__main" onClick={() => setZoom(true)} aria-label="Zoom image">
              <ShopImage key={current.url} src={current.url} width={1000} alt={current.alt || p.title} loading="eager" fetchPriority="high" sizes="(max-width: 1024px) 100vw, 50vw" />
            </button>
          ) : (
            <div className="vp-pd__main" />
          )}
          {images.length > 1 && (
            <>
              <button type="button" className="vp-pd__arrow vp-pd__arrow--prev" aria-label="Previous image" onClick={() => setSlide((s) => (s - 1 + images.length) % images.length)}>
                <Svg d="m15 18-6-6 6-6" />
              </button>
              <button type="button" className="vp-pd__arrow vp-pd__arrow--next" aria-label="Next image" onClick={() => setSlide((s) => (s + 1) % images.length)}>
                <Svg d="m9 18 6-6-6-6" />
              </button>
              <span className="vp-pd__counter">{slide + 1} / {images.length}</span>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className={`vp-pd__thumbwrap${thumbEdge.more ? " has-more" : ""}`}>
            {/* arrows step through the images; the row follows the selected thumbnail */}
            <button type="button" className="vp-pd__tarrow is-prev" onClick={() => setSlide((n) => Math.max(0, n - 1))} disabled={slide <= 0} aria-label="Previous image">
              <Svg d="m15 18-6-6 6-6" />
            </button>
            <div className="vp-pd__thumbs" role="list" ref={thumbsRef} onScroll={checkThumbs}>
              {images.map((g, i) => (
                <button key={g.url} type="button" role="listitem" className={`vp-pd__thumb${i === slide ? " is-on" : ""}`} onClick={() => setSlide(i)} aria-label={`Image ${i + 1}`}>
                  <ShopImage src={g.url} width={160} alt="" />
                </button>
              ))}
            </div>
            <button type="button" className="vp-pd__tarrow is-next" onClick={() => setSlide((n) => Math.min(images.length - 1, n + 1))} disabled={slide >= images.length - 1} aria-label="Next image">
              <Svg d="m9 18 6-6-6-6" />
            </button>
          </div>
        )}
      </div>

      {/* ---------- buy box ---------- */}
      <div className="vp-pd__info">
        <nav className="vp-pd__crumbs" aria-label="Breadcrumb">
          {p.crumbs.map((c) => (
            <span key={c.url}>
              <a href={c.url}>{c.label}</a>
              <i aria-hidden="true">/</i>
            </span>
          ))}
          <span aria-current="page">{p.title}</span>
        </nav>
        <h1 className="vp-pd__title">{p.title}</h1>
        {p.subtitle && <p className="vp-pd__subtitle">{p.subtitle}</p>}

        <div className="vp-pd__meta">
          {p.rating && p.rating.count > 0 && (
            <a href="#reviews" className="vp-pd__rating" aria-label={`Rated ${p.rating.avg.toFixed(1)} out of 5`}>
              <span className="vp-pd__stars" style={{ "--r": `${(p.rating.avg / 5) * 100}%` } as React.CSSProperties} aria-hidden="true">★★★★★</span>
              <b>{p.rating.avg.toFixed(1)}</b>
              <span>({p.rating.count} {p.rating.count === 1 ? "review" : "reviews"})</span>
            </a>
          )}
          <span className={`vp-pd__stock${p.variants.length > 0 && p.variants.every((v) => !v.available) ? " is-out" : !variant ? "" : available ? (low ? " is-low" : "") : " is-out"}`}>
            <i aria-hidden="true" />
            {p.variants.length > 0 && p.variants.every((v) => !v.available)
              ? p.labels.soldOut
              : !variant
                ? "Choose an option"
                : !available
                  ? p.labels.soldOut
                  : low
                    ? `Only ${stockLeft} left`
                    : "In stock"}
          </span>
          <div className="vp-pd__share">
            <span>Share:</span>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer"><Svg d={SHARE.fb} />Facebook</a>
            <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(p.title)}`} target="_blank" rel="noopener noreferrer"><Svg d={SHARE.x} />Twitter</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${p.title} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer"><Svg d={SHARE.wa} />WhatsApp</a>
            <button type="button" onClick={copyLink}><Svg d={SHARE.link} />{copied ? "Copied!" : "Copy link"}</button>
          </div>
        </div>

        <div className="vp-pd__price">
          <small className="vp-pd__price-label">Price:</small>
          <span className="vp-pd__now">{priceRange ?? money(price)}</span>
          {compare > 0 && <s className="vp-pd__was">{money(compare)}</s>}
          {compare > 0 && <span className="vp-pd__save">Save {money(compare - price)}</span>}
        </div>
        {p.labels.vatNote && <p className="vp-pd__vat">{p.labels.vatNote}</p>}

        {(p.intro || p.shortDesc) && (
          <div className="vp-pd__intro">
            <p>{p.intro || p.shortDesc}</p>
            <a href="#description">Read more</a>
          </div>
        )}
        {(p.vendor || keyRows.length > 0) && (
          <div className="vp-pd__ks" aria-label="Key specs">
            <p className="vp-pd__ks-head">
              <SpecIcon svg={specIconSvg("check", "")} />
              Key specs
            </p>
            <dl className="vp-pd__ks-grid">
              {p.vendor && (
                <div className="vp-pd__ks-item">
                  <span className="vp-pd__ks-ic"><SpecIcon svg={specIconSvg("brand", "")} /></span>
                  <dt>Brand</dt>
                  <dd>{p.vendorUrl ? <a href={p.vendorUrl}>{p.vendor}</a> : p.vendor}</dd>
                </div>
              )}
              {keyRows.map((r) => (
                <div key={r.key} className="vp-pd__ks-item">
                  <span className="vp-pd__ks-ic"><SpecIcon svg={specIconSvg(r.icon, r.label)} /></span>
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {p.together.length > 0 && (
          <div className="vp-pd__fbt">
            <p className="vp-pd__fbt-title">{p.togetherTitle || "Frequently bought together"}</p>
            <div className="vp-pd__fbt-grid">
              {p.together.map((t) => (
                <div key={t.handle} className="vp-pd__fbt-card">
                  <a href={t.url} className="vp-pd__fbt-img">{t.image ? <ShopImage src={t.image} width={160} alt="" /> : null}</a>
                  <div className="vp-pd__fbt-body">
                    <a href={t.url} className="vp-pd__fbt-name">{t.title}</a>
                    <b>{money(t.price)}</b>
                  </div>
                  <WishlistButton handle={t.handle} className="vp-pd__fbt-wish"><Svg d={HEART_D} /></WishlistButton>
                  {t.quick && (
                    <button type="button" className="vp-pd__fbt-qv" aria-label={`Quick view ${t.title}`} onClick={() => setQv(t.quick)}>
                      <Svg d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                      <span>Quick view</span>
                    </button>
                  )}
                  {t.variantId ? (
                    <button type="button" className="vp-pd__fbt-add" aria-label={`Add ${t.title} to cart`} onClick={() => quickAdd(t.variantId!)} disabled={quick === t.variantId}>
                      <Svg d={BAG_D} />
                    </button>
                  ) : t.quick ? (
                    // has options: open the quick view so the customer chooses before adding
                    <button type="button" className="vp-pd__fbt-add" aria-label={`Choose options for ${t.title}`} onClick={() => setQv(t.quick)}>
                      <Svg d={BAG_D} />
                    </button>
                  ) : (
                    <a href={t.url} className="vp-pd__fbt-add" aria-label={`Choose options for ${t.title}`}>
                      <Svg d={BAG_D} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* options */}
        {p.options.map((o, idx) => {
          if (o.hidden) return null;
          const colour = isColourOption(o.name);
          if (asDropdown(o.name, o.values.length)) {
            return (
              <div key={o.name} className={`vp-pd__opt${needPick && !picked[idx] ? " is-missing" : ""}`}>
                <label className="vp-pd__opt-label" htmlFor={`opt-${idx}`}>
                  {o.name}: <b>{picked[idx] || "Choose one"}</b>
                </label>
                <Dropdown
                  id={`opt-${idx}`}
                  value={picked[idx] ?? ""}
                  onChange={(v) => pick(idx, v)}
                  placeholder={`Choose ${o.name.toLowerCase()}`}
                  invalid={needPick && !picked[idx]}
                  items={o.values.map((v) => {
                    const st = valueState(idx, v);
                    return { value: v, label: v, dot: colour ? swatchOf(v) : null, disabled: st === "none", note: st === "soldout" ? "Sold out" : undefined };
                  })}
                />
              </div>
            );
          }
          return (
            <fieldset key={o.name} className={`vp-pd__opt${needPick && !picked[idx] ? " is-missing" : ""}`}>
              <legend>
                {o.name}: <b>{picked[idx] || "Choose one"}</b>
              </legend>
              <div className="vp-pd__values">
                {o.values.map((v) => {
                  const st = valueState(idx, v);
                  const on = picked[idx] === v;
                  const dot = colour ? swatchOf(v) : null;
                  return (
                    <button
                      key={v}
                      type="button"
                      className={`vp-pd__value${on ? " is-on" : ""}${st !== "ok" ? " is-out" : ""}`}
                      aria-pressed={on}
                      onClick={() => pick(idx, v)}
                      title={st === "soldout" ? `${v} (sold out)` : v}
                    >
                      {dot && <i style={{ background: dot }} aria-hidden="true" />}
                      {v}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        {p.flavours.length > 0 && (
          <div className={`vp-pd__opt${needPick && !flavour ? " is-missing" : ""}`}>
            <label className="vp-pd__opt-label" htmlFor="opt-flavour">
              Flavour: <b>{flavour || "Choose your flavour"}</b>
            </label>
            <Dropdown
              id="opt-flavour"
              value={flavour}
              onChange={(v) => {
                setFlavour(v);
                setNeedPick(false);
              }}
              placeholder={`Choose from ${p.flavours.length} flavours`}
              invalid={needPick && !flavour}
              items={p.flavours.map((f) => ({ value: f.name, label: f.name, dot: f.color || "#10b981", image: f.image || undefined, disabled: !f.inStock, note: f.inStock ? undefined : "Sold out" }))}
            />
          </div>
        )}

        {p.strengths.length > 0 && (
          <fieldset className={`vp-pd__opt${needPick && !strength ? " is-missing" : ""}`}>
            <legend>
              Nicotine strength: <b>{strength || "Choose one"}</b>
            </legend>
            <div className="vp-pd__seg" role="radiogroup">
              {p.strengths.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={strength === n} className={`vp-pd__seg-btn${strength === n ? " is-on" : ""}`} onClick={() => { setStrength(n); setNeedPick(false); }}>
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {p.addons.length > 0 && (
          <fieldset className="vp-pd__addons">
            <legend>{p.addonsHeading || "Add to your order"}</legend>
            {p.addons.map((a) => {
              const on = addons.includes(a.variantId);
              return (
                <label key={a.variantId} className={`vp-pd__addon${on ? " is-on" : ""}`}>
                  <input type="checkbox" checked={on} onChange={() => setAddons((x) => (on ? x.filter((y) => y !== a.variantId) : [...x, a.variantId]))} />
                  <span className="vp-pd__addon-box" aria-hidden="true"><Svg d="M20 6 9 17l-5-5" /></span>
                  {a.image && <ShopImage src={a.image} width={80} alt="" className="vp-pd__addon-img" />}
                  <span className="vp-pd__addon-text">
                    <span className="vp-pd__addon-title">{a.title}</span>
                    <small>{on ? "Added to your order" : "Tap to add"}</small>
                  </span>
                  <span className="vp-pd__addon-price">+{money(a.price)}</span>
                </label>
              );
            })}
          </fieldset>
        )}

        <div className="vp-pd__buy" ref={buyRef}>
          <div className="vp-pd__total">
            <span>
              <small>Total price</small>
              <b>{money(total)}</b>
            </span>
            <div className="vp-pd__qty" aria-label="Quantity">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={maxQty}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Math.min(maxQty, parseInt(e.target.value, 10) || 1)))}
                aria-label="Quantity"
              />
              <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div className="vp-pd__row">
            <button
              type="button"
              className={`vp-pd__add${done ? " is-done" : ""}${locked && !(p.variants.length > 0 && p.variants.every((v) => !v.available)) ? " is-locked" : ""}`}
              onClick={() => submit("add")}
              disabled={(!!variant && !available) || (p.variants.length > 0 && p.variants.every((v) => !v.available))}
              aria-disabled={locked}
            >
              {(!!variant && !available) || (p.variants.length > 0 && p.variants.every((v) => !v.available))
                ? p.labels.soldOut
                : busy === "add"
                  ? "Adding…"
                  : done
                    ? "Added to cart ✓"
                    : missing.length
                      ? `Select ${missing[0]} first`
                      : p.labels.add}
            </button>
            <WishlistButton handle={p.handle} className="vp-pd__wishbtn"><Svg d={HEART_D} /></WishlistButton>
          </div>
          {(!variant || available) && !(p.variants.length > 0 && p.variants.every((v) => !v.available)) && (
            <button type="button" className={`vp-pd__now-btn${locked ? " is-locked" : ""}`} onClick={() => submit("buy")} aria-disabled={locked}>
              {busy === "buy" ? "Going to checkout…" : p.labels.buy}
            </button>
          )}
          {needPick && missing.length > 0 && <p className="vp-pd__warn" role="alert">Please choose your {missing.join(" and ")} first.</p>}
          {p.whatsapp && (
            <a className="vp-pd__wa" href={`https://wa.me/${p.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={WA_PATH} /></svg>
              {(!!variant && !available) || (p.variants.length > 0 && p.variants.every((v) => !v.available))
                ? "Ask for restock on WhatsApp"
                : "Order on WhatsApp"}
            </a>
          )}
          {p.labels.deliveryNote && (
            <p className="vp-pd__delivery">
              <Svg d={ICONS.truck} />
              {p.labels.deliveryNote}
            </p>
          )}
        </div>

        {badgeList("is-main")}
      </div>

      {/* ---------- mobile sticky bar ---------- */}
      <div className={`vp-pd__bar${showBar ? " is-on" : ""}`} aria-hidden={!showBar}>
        <div className="vp-pd__bar-info">
          <b>{money(total)}</b>
          <span>{selectionText || p.title}</span>
        </div>
        <button type="button" className={locked ? "is-locked" : ""} onClick={() => submit("add")} disabled={!!variant && !available} aria-disabled={locked} tabIndex={showBar ? 0 : -1}>
          {!!variant && !available ? p.labels.soldOut : busy === "add" ? "Adding…" : done ? "Added ✓" : missing.length ? `Select ${missing[0]} first` : p.labels.add}
        </button>
      </div>

      {qv && <QuickView product={qv} money={money} onClose={() => setQv(null)} />}
      {zoom && current && (
        <div className="vp-pd__zoom" role="dialog" aria-modal="true" aria-label={p.title} onClick={() => setZoom(false)}>
          <button type="button" className="vp-pd__zoom-close" aria-label="Close" onClick={() => setZoom(false)}>
            <Svg d="M18 6 6 18M6 6l12 12" />
          </button>
          <span className="vp-pd__zoom-img" onClick={(e) => e.stopPropagation()}>
            <ShopImage src={current.url} width={1600} alt={current.alt || p.title} />
          </span>
        </div>
      )}
    </div>
  );
}

function SpecIcon({ svg }: { svg: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

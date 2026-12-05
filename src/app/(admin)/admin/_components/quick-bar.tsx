"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FolderOpen, Loader2, Package, PenLine, Plus, Search, ShoppingBag, User } from "lucide-react";
import { quickSearch, type QuickHit } from "./search-actions";

const KIND_ICON = { order: ShoppingBag, product: Package, customer: User, category: FolderOpen } as const;
const KIND_TONE = {
  order: "bg-violet-100 text-violet-600",
  product: "bg-emerald-100 text-emerald-600",
  customer: "bg-sky-100 text-sky-600",
  category: "bg-amber-100 text-amber-600",
} as const;

/** Top-bar search (Ctrl+K or /) across orders, products, customers, categories. */
export function QuickSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<QuickHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    }
    function onClick(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      const r = await quickSearch(term).catch(() => []);
      if (!alive) return;
      setHits(r);
      setIdx(0);
      setLoading(false);
    }, 220);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const shown = q.trim().length >= 2 ? hits : [];

  function go(h: QuickHit) {
    setOpen(false);
    setQ("");
    setHits([]);
    router.push(h.href);
  }

  return (
    <div ref={box} className="relative w-full max-w-md">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        ref={input}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setIdx((i) => Math.min(i + 1, shown.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setIdx((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && shown[idx]) {
            e.preventDefault();
            go(shown[idx]);
          } else if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        placeholder="Search orders, phone, products, customers…"
        className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-16 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 sm:block">Ctrl K</span>
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl">
          {loading && !shown.length && (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Searching…</p>
          )}
          {!loading && !shown.length && <p className="px-3 py-3 text-sm text-slate-400">Nothing found for “{q.trim()}”.</p>}
          {shown.map((h, i) => {
            const Icon = KIND_ICON[h.kind];
            return (
              <button
                key={`${h.kind}-${h.href}`}
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${i === idx ? "bg-violet-50" : "hover:bg-slate-50"}`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${KIND_TONE[h.kind]}`}><Icon size={15} /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-slate-800">{h.title}</span>
                  <span className="block truncate text-xs text-slate-400">{h.sub}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** "+ New" menu: the things the owner creates most. */
/** "+ New" menu; `perms` null = owner (everything). */
export function NewMenu({ perms = null }: { perms?: string[] | null }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, []);
  const items = [
    { label: "New product", href: "/admin/products/new", icon: Package, tone: "bg-emerald-100 text-emerald-600", perm: "catalog" },
    { label: "New category", href: "/admin/collections?new=1", icon: FolderOpen, tone: "bg-amber-100 text-amber-600", perm: "catalog" },
    { label: "New blog post", href: "/admin/articles/new", icon: PenLine, tone: "bg-sky-100 text-sky-600", perm: "website" },
  ].filter((it) => !perms || perms.includes(it.perm));
  if (!items.length) return null;
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white hover:bg-emerald-700"
        aria-label="Create new"
      >
        <Plus size={17} /> <span className="hidden sm:inline">New</span>
      </button>
      {open && (
        <div className="absolute left-0 top-12 z-40 w-56 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl">
          {items.map((it) => (
            <Link key={it.href} href={it.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <span className={`grid h-8 w-8 place-items-center rounded-lg ${it.tone}`}><it.icon size={15} /></span>
              {it.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

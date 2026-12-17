"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Check, Copy, ExternalLink, GripVertical, ImagePlus, Loader2, Plus, Search, Star, Trash2, Upload, X,
} from "lucide-react";
import { RichText } from "../../_components/rich-text";
import { MediaPickerModal } from "../../_components/media-picker-modal";
import { SlugInput } from "../../_components/slug-input";
import { HtmlContentField } from "../../_components/html-content";
import { Toggle } from "../../_components/kit";
import type { AdminProductDetail, AdminProductFeatureCard, EditorContext } from "./data";
import { deleteProductEditorAction, saveProductEditorAction, searchRelatedProductsAction } from "./actions";
import { SPEC_ICONS, SPEC_ICON_KEYS, SPEC_PRESETS, specIconSvg } from "@/lib/spec-icons";

const SPECS: { key: string; label: string; type?: "number"; presets?: string[]; group: "basics" | "device" | "taste" }[] = [
  { key: "badge", label: "Badge", group: "basics", presets: ["BEST SELLER", "NEW ARRIVAL", "TOP RATED", "HOT"] },
  { key: "subtitle", label: "Subtitle", group: "basics" },
  { key: "short_description", label: "Short description", group: "basics" },
  { key: "puffs", label: "Puff count", type: "number", group: "device", presets: ["5000", "8000", "10000", "15000", "20000", "50000"] },
  { key: "puff_range", label: "Puff range", group: "device" },
  { key: "nicotine_strength", label: "Nicotine strength", group: "device", presets: ["0mg", "20mg", "30mg", "50mg", "2%", "5%"] },
  { key: "battery_capacity", label: "Battery", group: "device", presets: ["500mAh", "650mAh", "850mAh", "1000mAh", "Rechargeable"] },
  { key: "charging_type", label: "Charging", group: "device", presets: ["Type-C", "Micro-USB", "Fast Charging"] },
  { key: "e_liquid_capacity", label: "E-liquid", group: "device", presets: ["2ml", "10ml", "14ml", "16ml", "18ml", "20ml"] },
  { key: "coil_type", label: "Coil", group: "device" },
  { key: "activation", label: "Activation", group: "device" },
  { key: "vg_pg_ratio", label: "VG/PG ratio", group: "device" },
  { key: "flavor_family", label: "Flavor family", group: "taste", presets: ["fruit_ice", "menthol", "tobacco", "dessert", "beverage"] },
  { key: "sweetness", label: "Sweetness (1–5)", type: "number", group: "taste" },
  { key: "cooling", label: "Cooling (1–5)", type: "number", group: "taste" },
  { key: "throat_hit", label: "Throat hit (1–5)", type: "number", group: "taste" },
  { key: "top_note", label: "Top note", group: "taste" },
  { key: "heart_note", label: "Heart note", group: "taste" },
  { key: "base_note", label: "Base note", group: "taste" },
];

const MAX_UPLOAD = 10 * 1024 * 1024;

async function uploadFile(file: File): Promise<{ id: string; url: string }> {
  if (file.size > MAX_UPLOAD) throw new Error(`${file.name} is larger than 10 MB.`);
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin-panel/upload", { method: "POST", body: form });
  const j = (await res.json()) as { ok?: boolean; id?: string; url?: string; resourceUrl?: string; error?: string };
  if (!j.ok) throw new Error(j.error || "Upload failed");
  return { id: String(j.id || ""), url: String(j.url || j.resourceUrl || "") };
}

const parseList = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String);
  try {
    const x: unknown = JSON.parse(String(v || "[]"));
    return Array.isArray(x) ? x.map(String) : [];
  } catch {
    return [];
  }
};

interface FeatureExtraRow {
  color: string;
  title: string;
  text: string;
}

function parseFeatureExtras(raw: string): FeatureExtraRow[] {
  if (!raw.trim()) return [];
  const lines = raw
    .replace(/\r?\n/g, "\n")
    .replaceAll("</p>", "\n")
    .replaceAll("</li>", "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .split("\n")
    .map((l) => l.replace(/&nbsp;/g, " ").trim())
    .filter(Boolean);
  return lines.map((line) => {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length >= 3) {
      return { color: parts[0] || "green", title: parts[1] || "", text: parts.slice(2).join(" ") };
    }
    if (parts.length === 2) {
      return { color: parts[0] || "green", title: "", text: parts[1] || "" };
    }
    return { color: "green", title: "", text: parts[0] || "" };
  });
}

function serializeFeatureExtras(rows: FeatureExtraRow[], style: string): string {
  return rows
    .map((r) => {
      const c = (r.color || "green").trim();
      if (style === "tiles") return `<p>${c}|${r.title}|${r.text}</p>`;
      return `<p>${c}|${r.text || r.title}</p>`;
    })
    .join("");
}

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const MAIN_SPECS = ["puffs", "nicotine_strength"];
const tupleKey = (t: string[]) => t.join(" ␟ ");

function cartesian(lists: string[][]): string[][] {
  if (!lists.length) return [[]];
  return lists.reduce<string[][]>((acc, list) => acc.flatMap((a) => list.map((v) => [...a, v])), [[]]);
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

function Panel({ title, desc, action, children }: { title: string; desc?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>
          {desc && <p className="mt-0.5 text-xs text-slate-400">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function VariantImagePicker({ value, media, onChange }: { value: string; media: { key: string; url: string; alt: string }[]; onChange: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);
  const cur = media.find((m) => m.key === value);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={cur ? cur.alt || "Change photo" : "Choose a photo"}
        className={`grid h-12 w-12 place-items-center overflow-hidden rounded-lg border-2 bg-white ${cur ? "border-violet-300" : "border-dashed border-slate-300 text-slate-400 hover:border-violet-300"}`}
      >
        {cur ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cur.url} alt={cur.alt} className="h-full w-full object-contain" />
        ) : (
          <ImagePlus size={16} />
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-14 z-30 w-[300px] rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
          <p className="px-1 pb-2 text-xs font-semibold text-slate-500">Choose this version&apos;s photo</p>
          <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className={`grid aspect-square place-items-center rounded-lg border-2 text-[10px] font-medium text-slate-500 ${value === "" ? "border-violet-500 bg-violet-50" : "border-dashed border-slate-200 hover:border-slate-300"}`}
            >
              No photo
            </button>
            {media.map((m, i) => (
              <button
                key={m.key}
                type="button"
                title={m.alt || `Photo ${i + 1}`}
                onClick={() => {
                  onChange(m.key);
                  setOpen(false);
                }}
                className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-white ${m.key === value ? "border-violet-500 ring-2 ring-violet-200" : "border-slate-100 hover:border-violet-300"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.alt} loading="lazy" className="h-full w-full object-contain" />
                <span className="absolute bottom-0 left-0 rounded-tr bg-white/90 px-1 text-[9px] font-semibold text-slate-500">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface MediaItem {
  key: string;
  id?: string;
  fileId?: string;
  source?: string;
  url: string;
  alt: string;
  origAlt?: string;
  deleted?: boolean;
}

interface VariantRow {
  key: string;
  options: string[];
  id?: string;
  price: string;
  compareAtPrice: string;
  sku: string;
  stock: string;
  imageKey: string;
  origImageKey: string;
}

interface CustomSpecItem {
  name: string;
  value: string;
  featured?: boolean;
  icon?: string;
}

export function ProductForm({
  ctx,
  detail,
  duplicateOf,
  justSaved,
}: {
  ctx: EditorContext;
  detail?: AdminProductDetail;
  duplicateOf?: AdminProductDetail;
  justSaved?: boolean;
}) {
  const router = useRouter();
  const src = detail || duplicateOf;
  const isNew = !detail;
  const productId = detail?.id;
  const numericId = detail?.numericId;

  // ----- basic fields -----
  const [title, setTitle] = useState<string>(src ? (duplicateOf ? `${src.title} (Copy)` : src.title) : "");
  const [handle, setHandle] = useState<string>(detail?.handle || "");
  const [handleTouched, setHandleTouched] = useState<boolean>(!!detail);
  const [description, setDescription] = useState<string>(src?.descriptionHtml || "");
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState<"ACTIVE" | "DRAFT" | "ARCHIVED">(detail?.status || "DRAFT");
  const [vendor, setVendor] = useState<string>(src?.vendor || "");
  const [productType, setProductType] = useState<string>(src?.productType || "");
  const [tags, setTags] = useState<string>(src?.tags || "");
  const [seoTitle, setSeoTitle] = useState<string>(detail?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState<string>(detail?.seoDescription || "");
  const [collectionIds, setCollectionIds] = useState<string[]>(src?.collections || []);
  const [colQuery, setColQuery] = useState("");

  // ----- media -----
  const [media, setMedia] = useState<MediaItem[]>(() =>
    (src?.media || []).map((m) =>
      duplicateOf
        ? { key: `dup:${m.fileId}`, fileId: m.fileId, source: m.url, url: m.url, alt: m.altText || "" }
        : { key: `id:${m.id}`, id: m.id, fileId: m.fileId, url: m.url, alt: m.altText || "", origAlt: m.altText || "" },
    ),
  );
  const [uploading, setUploading] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [libOpen, setLibOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ----- options & variants -----
  const realOptions = (src?.options || []).filter(
    (o) => !(o.name === "Title" && o.values.every((v) => v === "Default Title")),
  );
  const [options, setOptions] = useState<{ name: string; values: string[] }[]>(
    realOptions.map((o) => ({ name: o.name, values: [...o.values] })),
  );
  const [optionDraft, setOptionDraft] = useState<Record<number, string>>({});
  const [dragOptIdx, setDragOptIdx] = useState<number | null>(null);
  const [overOptIdx, setOverOptIdx] = useState<number | null>(null);

  const reorderOption = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= options.length || to >= options.length) return;
    const perm = options.map((_, i) => i);
    const [moved] = perm.splice(from, 1);
    perm.splice(to, 0, moved);
    setOptions((all) => perm.map((idx) => all[idx]));
    setOptionDraft((d) => {
      const next: Record<number, string> = {};
      perm.forEach((oldIdx, newIdx) => {
        if (d[oldIdx]) next[newIdx] = d[oldIdx];
      });
      return next;
    });
    setRows((cur) => {
      const next: Record<string, VariantRow> = {};
      for (const r of Object.values(cur)) {
        const nextOpts = r.options.length === perm.length ? perm.map((idx) => r.options[idx] ?? "") : r.options;
        const nextKey = tupleKey(nextOpts);
        next[nextKey] = { ...r, key: nextKey, options: nextOpts };
      }
      return next;
    });
  };

  const tracked = ctx.tracked !== false;
  const [mergeOptions, setMergeOptions] = useState<boolean>(String(src?.vape?.merge_options ?? "") === "true");
  const [rows, setRows] = useState<Record<string, VariantRow>>(() => {
    const out: Record<string, VariantRow> = {};
    for (const v of src?.variants || []) {
      const t = realOptions.length ? v.selectedOptions.map((s) => s.value) : [];
      const key = tupleKey(t);
      const img = v.media?.[0];
      const origMedia = src?.media.find((m) => m.id === img?.id);
      const imageKey = img ? (duplicateOf && origMedia ? `dup:${origMedia.fileId}` : `id:${img.id}`) : "";
      out[key] = {
        key,
        options: t,
        id: duplicateOf ? undefined : v.id,
        price: v.price || "",
        compareAtPrice: v.compareAtPrice || "",
        sku: duplicateOf ? "" : v.sku || "",
        stock: String(v.inventoryQuantity ?? ""),
        imageKey,
        origImageKey: duplicateOf ? "" : imageKey,
      };
    }
    if (!Object.keys(out).length) {
      out[""] = { key: "", options: [], price: "", compareAtPrice: "", sku: "", stock: "0", imageKey: "", origImageKey: "" };
    }
    return out;
  });

  // ----- vape specs -----
  const [specs, setSpecs] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {};
    for (const s of SPECS) {
      const v = src?.vape?.[s.key];
      if (v != null && String(v) !== "") o[s.key] = String(v);
    }
    return o;
  });
  const origSpecKeys = useMemo(
    () => (duplicateOf ? [] : SPECS.map((s) => s.key).filter((k) => detail?.vape?.[k])),
    [detail, duplicateOf],
  );
  const [customSpecs, setCustomSpecs] = useState<CustomSpecItem[]>(() => {
    try {
      const raw: unknown = JSON.parse(src?.vape?.custom_specs || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object" && "name" in r && (r as Record<string, unknown>).name))
        .map((r) => ({ name: String(r.name), value: String(r.value ?? ""), featured: r.featured === true, icon: typeof r.icon === "string" ? r.icon : "auto" }));
    } catch {
      return [];
    }
  });
  const [featuredSpecKeys, setFeaturedSpecKeys] = useState<string[]>(() => {
    try {
      const raw: unknown = JSON.parse(src?.vape?.key_spec_keys || "[]");
      return Array.isArray(raw) ? raw.map(String) : [];
    } catch {
      return [];
    }
  });
  const [visibleSpecKeys, setVisibleSpecKeys] = useState<string[]>(() =>
    SPECS.filter((s) => s.group !== "taste" && String(src?.vape?.[s.key] ?? "").trim() !== "").map((s) => s.key),
  );
  const [showNicOptions, setShowNicOptions] = useState<boolean>(() => parseList(src?.vape?.nicotine_options).length > 0);
  const [nicotineOptions, setNicotineOptions] = useState<string[]>(parseList(src?.vape?.nicotine_options));
  const [nicDraft, setNicDraft] = useState("");
  const [flavors, setFlavors] = useState<string[]>(parseList(src?.vape?.flavors));

  // ----- content blocks -----
  const [featureCards, setFeatureCards] = useState<AdminProductFeatureCard[]>(
    (src?.featureCards || []).map((c) => ({ ...c })),
  );
  const [faqs, setFaqs] = useState<{ id?: string; question: string; answer: string }[]>(
    (src?.faqs || []).map((f) => ({ id: duplicateOf ? undefined : f.id, question: f.question, answer: f.answer })),
  );
  const [contentHtml, setContentHtml] = useState<string>(src?.contentHtml || "");
  const [reviews, setReviews] = useState<{ id?: string; author: string; rating: number; title: string; body: string; verified: boolean }[]>(
    (src?.reviews || []).map((r) => ({
      id: duplicateOf ? undefined : r.id,
      author: r.author,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verified: r.verified,
    })),
  );
  const [related, setRelated] = useState<{ handle: string; title: string }[]>(src?.related || []);
  const [addons, setAddons] = useState<{ handle: string; title: string }[]>(src?.addons || []);
  const [addQuery, setAddQuery] = useState("");
  const [addResults, setAddResults] = useState<{ handle: string; title: string }[]>([]);
  const [addBusy, setAddBusy] = useState(false);
  const [relQuery, setRelQuery] = useState("");
  const [relResults, setRelResults] = useState<{ handle: string; title: string }[]>([]);
  const [relBusy, setRelBusy] = useState(false);

  // ----- save state -----
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(
    justSaved ? { ok: true, text: "Saved — the store shows the change now." } : null,
  );
  useEffect(() => {
    if (!justSaved) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [justSaved]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const formSnap = useMemo(
    () =>
      JSON.stringify([
        title, handle, description, status, vendor, productType, tags, seoTitle, seoDescription,
        collectionIds, media, options, rows, specs, customSpecs, featuredSpecKeys, nicotineOptions,
        flavors, featureCards, faqs, contentHtml, reviews, related, addons, mergeOptions,
      ]),
    [
      title, handle, description, status, vendor, productType, tags, seoTitle, seoDescription,
      collectionIds, media, options, rows, specs, customSpecs, featuredSpecKeys, nicotineOptions,
      flavors, featureCards, faqs, contentHtml, reviews, related, addons, mergeOptions,
    ],
  );
  const baseSnapRef = useRef<string | null>(null);
  const settledRef = useRef(false);

  // Lock in baseline snapshot after initial mount + RichText DOM normalization settle
  useEffect(() => {
    const id = setTimeout(() => {
      baseSnapRef.current = formSnap;
      settledRef.current = true;
      setDirty(false);
    }, 150);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!settledRef.current || baseSnapRef.current === null) return;
    setDirty(formSnap !== baseSnapRef.current);
  }, [formSnap]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  /* ---------- derived variant list ---------- */
  const combos = useMemo(() => {
    const live = options.filter((o) => o.name.trim() && o.values.length);
    return live.length ? cartesian(live.map((o) => o.values)) : [[]];
  }, [options]);
  const liveOptions = options.filter((o) => o.name.trim() && o.values.length);
  const visibleRows: VariantRow[] = combos.map((t) => {
    const key = tupleKey(t);
    const base = rows[key] || rows[""] || Object.values(rows)[0];
    return (
      rows[key] || {
        key,
        options: t,
        price: base?.price || "",
        compareAtPrice: base?.compareAtPrice || "",
        sku: "",
        stock: "0",
        imageKey: "",
        origImageKey: "",
      }
    );
  });
  const orphanCount = Object.values(rows).filter((r) => r.id && !combos.some((t) => tupleKey(t) === r.key)).length;

  const setRow = (r: VariantRow, patch: Partial<VariantRow>) => setRows((all) => ({ ...all, [r.key]: { ...r, ...patch } }));
  const [sale, setSale] = useState<boolean>(() => Object.values(rows).some((r) => String(r.compareAtPrice ?? "").trim() !== ""));
  const [allPrice, setAllPrice] = useState("");
  const [allCompare, setAllCompare] = useState("");
  const [allStock, setAllStock] = useState("");
  const [bulkScope, setBulkScope] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const allVisibleSelected = visibleRows.length > 0 && visibleRows.every((r) => selectedSet.has(r.key));
  const toggleRowKey = (key: string) =>
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const toggleAllVisible = () =>
    setSelectedKeys(allVisibleSelected ? [] : visibleRows.map((r) => r.key));
  const bulkTargetRows = useMemo(() => {
    const picked = visibleRows.filter((r) => selectedSet.has(r.key));
    if (picked.length) return picked;
    if (!bulkScope) return visibleRows;
    const sep = bulkScope.indexOf(":");
    if (sep < 0) return visibleRows;
    const oi = Number(bulkScope.slice(0, sep));
    const val = bulkScope.slice(sep + 1);
    const matched = visibleRows.filter((r) => r.options[oi] === val);
    return matched.length ? matched : visibleRows;
  }, [bulkScope, visibleRows, selectedSet]);

  const setAllRows = (patch: Partial<VariantRow>, scoped = false) =>
    setRows((all) => {
      const n = { ...all };
      const targets = scoped ? bulkTargetRows : visibleRows;
      for (const r of targets) n[r.key] = { ...r, ...(n[r.key] ?? {}), ...patch };
      return n;
    });
  const IN_STOCK = "999";

  /* ---------- media ---------- */
  const liveMedia = media.filter((m) => !m.deleted);
  const addFiles = useCallback(async (files: FileList | File[] | null) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setUploading((n) => n + list.length);
    for (const f of list) {
      try {
        const up = await uploadFile(f);
        setMedia((m) =>
          m.some((x) => x.url === up.url)
            ? m
            : [...m, { key: `file:${up.id}`, fileId: up.id, source: up.url, url: up.url, alt: "" }],
        );
      } catch (e) {
        notify(false, e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }, []);

  const moveMedia = (from: number, to: number) => {
    setMedia((m) => {
      const live = m.filter((x) => !x.deleted);
      const dead = m.filter((x) => x.deleted);
      const [it] = live.splice(from, 1);
      live.splice(to, 0, it);
      return [...live, ...dead];
    });
  };

  /* ---------- related search ---------- */
  async function searchRelated() {
    const q = relQuery.trim();
    if (!q) return;
    setRelBusy(true);
    const r = await searchRelatedProductsAction(q, handle);
    setRelBusy(false);
    if (r.ok) setRelResults(r.products);
  }

  async function searchAddons() {
    const q = addQuery.trim();
    if (!q) return;
    setAddBusy(true);
    const r = await searchRelatedProductsAction(q, handle);
    setAddBusy(false);
    if (r.ok) setAddResults(r.products);
  }

  /* ---------- save ---------- */
  async function save() {
    if (!title.trim()) return notify(false, "Title is required.");
    if (!collectionIds.length) return notify(false, "Pick at least one collection so the product shows in the store.");
    if (visibleRows.some((r) => r.price === "" || isNaN(Number(r.price)))) return notify(false, "Every variant needs a price.");
    setSaving(true);

    const vape: Record<string, unknown> = {};
    for (const s of SPECS) if ((specs[s.key] ?? "").trim() !== "") vape[s.key] = specs[s.key].trim();
    vape.custom_specs = customSpecs
      .filter((c) => c.name.trim() && c.value.trim())
      .map((c) => ({ name: c.name.trim(), value: c.value.trim(), ...(c.featured ? { featured: true } : {}), ...(c.icon && c.icon !== "auto" ? { icon: c.icon } : {}) }));
    vape.key_spec_keys = featuredSpecKeys;
    vape.nicotine_options = nicotineOptions;
    vape.flavors = flavors;
    vape.feature_cards = featureCards
      .map((c) => ({
        ...c,
        extras: serializeFeatureExtras(
          parseFeatureExtras(c.extras).filter((r) => r.title.trim() || r.text.trim()),
          c.extrasStyle || "checklist",
        ),
      }))
      .filter((c) => c.headingTop.trim() || c.headingAccent.trim() || c.body.trim() || c.extras.trim());
    vape.merge_options = mergeOptions && liveOptions.length > 1;
    const vapeDeleteKeys = origSpecKeys.filter((k) => !(specs[k] ?? "").trim());
    if (!vape.merge_options && String(src?.vape?.merge_options ?? "") === "true") vapeDeleteKeys.push("merge_options");

    const deleteMediaIds = media.filter((m) => m.deleted && m.id).map((m) => m.id!);
    const orphans = Object.values(rows).filter((v) => v.id && !visibleRows.some((x) => x.id === v.id));

    const r = await saveProductEditorAction({
      id: productId,
      title: title.trim(),
      handle: handle.trim() || undefined,
      descriptionHtml: description,
      vendor,
      productType,
      tags,
      status,
      seoTitle,
      seoDescription,
      collectionIds,
      options: liveOptions,
      variants: visibleRows.map((v) => ({
        id: v.id,
        options: v.options,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        sku: v.sku,
        stock: v.stock,
        imageKey: v.imageKey,
      })),
      deleteVariantIds: orphans.map((v) => v.id!).filter(Boolean),
      media: liveMedia.map((m) => ({
        key: m.key,
        id: m.id,
        fileId: m.fileId,
        sourceUrl: m.source,
        alt: m.alt,
      })),
      deleteMediaIds,
      vape,
      vapeDeleteKeys,
      contentHtml,
      faqs: faqs.filter((f) => f.question.trim()).map((f, i) => ({ question: f.question, answer: f.answer, position: i })),
      reviews: reviews.map((rv) => ({
        id: rv.id,
        author: rv.author,
        rating: rv.rating,
        title: rv.title,
        body: rv.body,
        verified: rv.verified,
      })),
      relatedHandles: related.map((x) => x.handle),
      addonHandles: addons.map((x) => x.handle),
    });

    setSaving(false);
    if (!r.ok) return notify(false, r.error || "Save failed.");
    baseSnapRef.current = formSnap;
    setDirty(false);
    notify(true, r.message || "Saved.");
    const newId = r.id || productId;
    if (newId) router.replace(`/admin/products/${newId}?saved=${Date.now()}`);
  }

  async function remove() {
    if (!productId) return;
    setSaving(true);
    const r = await deleteProductEditorAction(productId);
    setSaving(false);
    if (!r.ok) return notify(false, r.error || "Delete failed.");
    setDirty(false);
    router.replace("/admin/products");
    router.refresh();
  }

  // Ctrl/Cmd+S saves.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving]);

  const filteredCols = ctx.collections.filter(
    (c) => c.handle !== "frontpage" && (!colQuery || c.title.toLowerCase().includes(colQuery.toLowerCase())),
  );
  const selectedCols = ctx.collections.filter((c) => collectionIds.includes(c.id));
  const totalStock = visibleRows.reduce((s, r) => s + (parseInt(r.stock, 10) || 0), 0);
  const seoTitleShown = seoTitle || title || "Product title";
  const seoDescShown = seoDescription || description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "Product description";
  const handleShown = handle || slug(title) || "product-handle";

  return (
    <div className="pb-24">
      {/* Sticky header */}
      <div className="sticky top-[118px] z-10 mb-5 rounded-2xl border border-slate-100 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/products" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60" aria-label="Back to products">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-violet-600">
              {isNew ? (duplicateOf ? "Duplicate product" : "Create product") : "Update product"}
            </p>
            <h1 className="truncate text-lg font-semibold text-slate-900">{isNew ? title || "New product" : title || "Untitled"}</h1>
          </div>
          {dirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
          {!isNew && detail && (
            <>
              <a
                href={`/products/${detail.handle}`}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60 sm:inline-flex"
              >
                <ExternalLink size={15} /> View
              </a>
              <Link
                href={`/admin/products/new?duplicate=${numericId}`}
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60 sm:inline-flex"
              >
                <Copy size={15} /> Duplicate
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* ---------------- left column ---------------- */}
        <div className="space-y-5 lg:col-span-2">
          <Panel title="Product Basic Information">
            <div className="space-y-4">
              <Field label="Title">
                <input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!handleTouched) setHandle("");
                  }}
                  placeholder="e.g. Elf Bar BC10000 Puffs Disposable Vape"
                  className={inputCls}
                />
              </Field>
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">Description</span>
                <RichText value={description} onChange={setDescription} minHeight={180} placeholder="Describe the product…" />
              </div>
            </div>
          </Panel>

          {/* Media */}
          <Panel title="Product Images" desc="The first image is the main product photo. Drag to reorder.">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-3 transition ${dragOver ? "border-emerald-400 bg-emerald-50" : "border-slate-200"}`}
            >
              {liveMedia.length > 0 && (
                <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {liveMedia.map((m, i) => (
                    <div
                      key={m.key}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/media-index", String(i))}
                      onDrop={(e) => {
                        const from = e.dataTransfer.getData("text/media-index");
                        if (from !== "") {
                          e.preventDefault();
                          e.stopPropagation();
                          moveMedia(Number(from), i);
                        }
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.alt} className="aspect-square w-full object-cover" />
                      {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>}
                      {!m.id && <span className="absolute right-1.5 top-1.5 rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">New</span>}
                      <span className="absolute left-1.5 top-8 hidden cursor-grab rounded bg-white/90 p-0.5 text-slate-500 group-hover:block"><GripVertical size={14} /></span>
                      <button
                        type="button"
                        onClick={() => setMedia((all) => (m.id ? all.map((x) => (x.key === m.key ? { ...x, deleted: true } : x)) : all.filter((x) => x.key !== m.key)))}
                        className="absolute right-1.5 top-8 hidden rounded bg-white/90 p-1 text-rose-600 shadow group-hover:block"
                        aria-label="Remove image"
                      >
                        <Trash2 size={14} />
                      </button>
                      <input
                        value={m.alt}
                        onChange={(e) => setMedia((all) => all.map((x) => (x.key === m.key ? { ...x, alt: e.target.value } : x)))}
                        placeholder="Alt text (for Google)"
                        className="w-full border-t border-slate-100 px-2 py-1.5 text-xs outline-none focus:bg-emerald-50"
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-col items-center justify-center gap-2 py-4 text-center">
                <ImagePlus size={28} className="text-slate-300" />
                <p className="text-sm text-slate-500">Drop images here or</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                    <Upload size={14} /> Upload
                  </button>
                  <button type="button" onClick={() => setLibOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50">
                    Choose from Library
                  </button>
                </div>
                <MediaPickerModal
                  open={libOpen}
                  onClose={() => setLibOpen(false)}
                  onSelect={(item) => setMedia((m) => [...m, { key: `src:${item.url}:${Date.now()}`, source: item.url, url: item.url, alt: item.alt || title }])}
                />
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
                {uploading > 0 && <p className="flex items-center gap-1.5 text-xs text-slate-500"><Loader2 size={14} className="animate-spin" /> Uploading {uploading}…</p>}
                <div className="mt-1 flex w-full max-w-md gap-2">
                  <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="…or paste an image link (/media/… or https://…)" className={inputCls} />
                  <button
                    type="button"
                    onClick={() => {
                      const u = urlInput.trim();
                      if (!/^(\/media\/|https?:\/\/)/.test(u)) return notify(false, "Paste a /media/… or https:// image link.");
                      setMedia((m) => [...m, { key: `src:${u}:${Date.now()}`, source: u, url: u, alt: "" }]);
                      setUrlInput("");
                    }}
                    className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
            {media.some((m) => m.deleted) && (
              <p className="mt-2 text-xs text-rose-600">{media.filter((m) => m.deleted).length} image(s) will be removed when you save.</p>
            )}
          </Panel>

          {/* Variants / pricing */}
          <Panel
            title={liveOptions.length ? `Product Stock & Variants (${visibleRows.length})` : "Product Price & Stock"}
            desc={liveOptions.length ? `${tracked ? `Total stock ${totalStock}. ` : ""}Every combination of the option values below is one version.` : "Add options (flavour, colour, box…) if this product comes in versions."}
          >
            <div className="space-y-3">
              {options.map((o, oi) => (
                <div
                  key={oi}
                  draggable={options.length > 1}
                  onDragStart={(e) => {
                    setDragOptIdx(oi);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (dragOptIdx === null) return;
                    e.preventDefault();
                    if (overOptIdx !== oi) setOverOptIdx(oi);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragOptIdx !== null) reorderOption(dragOptIdx, oi);
                    setDragOptIdx(null);
                    setOverOptIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragOptIdx(null);
                    setOverOptIdx(null);
                  }}
                  className={`rounded-lg border p-3 transition ${
                    overOptIdx === oi && dragOptIdx !== oi
                      ? "border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/30"
                      : dragOptIdx === oi
                        ? "border-slate-300 opacity-60"
                        : "border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {options.length > 1 && (
                      <span
                        className="cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing"
                        title="Drag to reorder option"
                      >
                        <GripVertical size={16} />
                      </span>
                    )}
                    <input
                      value={o.name}
                      onChange={(e) => setOptions((all) => all.map((x, j) => (j === oi ? { ...x, name: e.target.value } : x)))}
                      placeholder="Option name, e.g. Flavor"
                      className={`${inputCls} max-w-[220px] font-medium`}
                    />
                    <div className="ml-auto flex items-center gap-1">
                      {options.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={oi === 0}
                            onClick={() => reorderOption(oi, oi - 1)}
                            className="rounded px-1.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            title="Move up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={oi === options.length - 1}
                            onClick={() => reorderOption(oi, oi + 1)}
                            className="rounded px-1.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            title="Move down"
                          >
                            ↓
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => setOptions((all) => all.filter((_, j) => j !== oi))} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove option">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {o.values.map((v) => (
                      <span key={v} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1.5 text-xs text-slate-700">
                        {v}
                        <button type="button" onClick={() => setOptions((all) => all.map((x, j) => (j === oi ? { ...x, values: x.values.filter((y) => y !== v) } : x)))} className="rounded-full p-0.5 hover:bg-slate-200" aria-label={`Remove ${v}`}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <input
                      value={optionDraft[oi] || ""}
                      onChange={(e) => setOptionDraft((d) => ({ ...d, [oi]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          const vals = (optionDraft[oi] || "").split(",").map((x) => x.trim()).filter(Boolean);
                          if (!vals.length) return;
                          setOptions((all) => all.map((x, j) => (j === oi ? { ...x, values: [...x.values, ...vals.filter((v) => !x.values.includes(v))] } : x)));
                          setOptionDraft((d) => ({ ...d, [oi]: "" }));
                        }
                      }}
                      placeholder="Type a value, press Enter"
                      className="min-w-[160px] flex-1 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              ))}
              {options.length < 3 && (
                <button type="button" onClick={() => setOptions((all) => [...all, { name: "", values: [] }])} className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
                  <Plus size={15} /> Add option (flavour, nicotine, size…)
                </button>
              )}

              {/* Switches + set-for-all */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
                <Toggle
                  checked={sale}
                  onChange={(on) => {
                    setSale(on);
                    if (!on) setAllRows({ compareAtPrice: "" });
                  }}
                  label="Old price (on sale)"
                />
                {liveOptions.length > 1 && (
                  <Toggle checked={mergeOptions} onChange={setMergeOptions} label="Website: options in one dropdown" />
                )}
                <span className="ml-auto inline-flex items-center gap-1.5">
                  <button type="button" onClick={() => setAllRows({ stock: "0" })} className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100">All out of stock</button>
                  {!tracked && (
                    <button type="button" onClick={() => setAllRows({ stock: IN_STOCK })} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100">All in stock</button>
                  )}
                </span>
              </div>
              {visibleRows.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 px-3 py-2 text-xs">
                  <span className="font-semibold text-emerald-800">Set for:</span>
                  {selectedKeys.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-2 py-1 font-semibold text-emerald-900">
                      {selectedKeys.length} marked
                      <button type="button" onClick={() => setSelectedKeys([])} className="text-emerald-700 hover:underline">
                        (clear)
                      </button>
                    </span>
                  ) : liveOptions.length > 1 ? (
                    <select
                      value={bulkScope}
                      onChange={(e) => setBulkScope(e.target.value)}
                      className="h-8 rounded-lg border border-emerald-200 bg-white px-2 text-xs font-semibold text-emerald-900 outline-none focus:border-emerald-500"
                    >
                      <option value="">All {visibleRows.length} versions</option>
                      {liveOptions.map((o, oi) =>
                        o.values.map((v) => (
                          <option key={`${oi}:${v}`} value={`${oi}:${v}`}>
                            {o.name}: {v}
                          </option>
                        )),
                      )}
                    </select>
                  ) : (
                    <span className="font-semibold text-emerald-800">all {visibleRows.length} versions:</span>
                  )}
                  <input value={allPrice} onChange={(e) => setAllPrice(e.target.value)} inputMode="decimal" placeholder="Price" className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-emerald-500" />
                  <button type="button" disabled={!allPrice} onClick={() => setAllRows({ price: allPrice }, true)} className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-40">Apply</button>
                  {sale && (
                    <>
                      <input value={allCompare} onChange={(e) => setAllCompare(e.target.value)} inputMode="decimal" placeholder="Old price" className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-emerald-500" />
                      <button type="button" disabled={!allCompare} onClick={() => setAllRows({ compareAtPrice: allCompare }, true)} className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-40">Apply</button>
                    </>
                  )}
                  {tracked ? (
                    <>
                      <input value={allStock} onChange={(e) => setAllStock(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="Stock" className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-emerald-500" />
                      <button type="button" disabled={!allStock} onClick={() => setAllRows({ stock: allStock }, true)} className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-40">Apply</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => setAllRows({ stock: IN_STOCK }, true)} className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700">
                        Mark in stock
                      </button>
                      <button type="button" onClick={() => setAllRows({ stock: "0" }, true)} className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700">
                        Mark out of stock
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-slate-200 [&_th]:border [&_th]:border-slate-200">
                  <thead className="bg-slate-50 text-left text-xs text-slate-500">
                    <tr>
                      {visibleRows.length > 1 && (
                        <th className="w-9 px-2.5 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleAllVisible}
                            aria-label="Select all variants"
                            className="h-4 w-4 cursor-pointer rounded accent-emerald-600"
                          />
                        </th>
                      )}
                      {liveOptions.map((o) => (
                        <th key={o.name} className="border-r border-slate-200 px-3 py-2 font-semibold text-slate-600">{o.name}</th>
                      ))}
                      <th className="px-3 py-2 font-medium">Price (AED)</th>
                      {sale && <th className="px-3 py-2 font-medium">Old price</th>}
                      <th className="px-3 py-2 font-medium">{tracked ? "Stock" : "Availability"}</th>
                      {liveOptions.length > 0 && liveMedia.length > 0 && <th className="px-3 py-2 font-medium">Image</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleRows.map((r) => (
                      <tr key={r.key} className={selectedSet.has(r.key) ? "bg-emerald-50/40" : ""}>
                        {visibleRows.length > 1 && (
                          <td className="px-2.5 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={selectedSet.has(r.key)}
                              onChange={() => toggleRowKey(r.key)}
                              aria-label={`Select ${r.options.join(" / ") || "variant"}`}
                              className="h-4 w-4 cursor-pointer rounded accent-emerald-600"
                            />
                          </td>
                        )}
                        {liveOptions.map((o, oi) => (
                          <td key={o.name} className="whitespace-nowrap border-r border-slate-100 px-3 py-2 font-medium text-slate-700">
                            {r.options[oi]}
                            {oi === liveOptions.length - 1 && !r.id && <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">new</span>}
                          </td>
                        ))}
                        <td className="px-3 py-2"><input inputMode="decimal" value={r.price} onChange={(e) => setRow(r, { price: e.target.value })} className={`${inputCls} w-24`} /></td>
                        {sale && (
                          <td className="px-3 py-2"><input inputMode="decimal" value={r.compareAtPrice} onChange={(e) => setRow(r, { compareAtPrice: e.target.value })} placeholder="—" className={`${inputCls} w-24`} /></td>
                        )}
                        <td className="px-3 py-2">
                          {tracked ? (
                            <input inputMode="numeric" value={r.stock} onChange={(e) => setRow(r, { stock: e.target.value.replace(/[^\d]/g, "") })} className={`${inputCls} w-20`} />
                          ) : (
                            <Toggle checked={Number(r.stock) > 0} onChange={(on) => setRow(r, { stock: on ? IN_STOCK : "0" })} label={Number(r.stock) > 0 ? "In stock" : "Out"} />
                          )}
                        </td>
                        {liveOptions.length > 0 && liveMedia.length > 0 && (
                          <td className="px-3 py-2">
                            <VariantImagePicker value={r.imageKey} media={liveMedia} onChange={(k) => setRow(r, { imageKey: k })} />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {orphanCount > 0 && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  {orphanCount} existing variant(s) no longer match the options above and will be deleted when you save.
                </p>
              )}
            </div>
          </Panel>

          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm hover:bg-slate-50"
          >
            <span>
              <span className="block text-[15px] font-semibold text-slate-800">{more ? "Hide more options" : "More options"}</span>
              <span className="block text-xs text-slate-400">
                Specifications, page content, reviews ({reviews.length}), Google listing (SEO), related products — only if you need them.
              </span>
            </span>
            <span className={`text-xl text-slate-400 transition ${more ? "rotate-180" : ""}`}>⌄</span>
          </button>

          {more && (
            <>
              {/* Feature Cards */}
              <Panel title={`Feature Cards (${featureCards.length})`} desc="Rich feature sections shown in the Description tab on the product page.">
                <div className="space-y-4">
                  {featureCards.map((fc, i) => (
                    <div key={i} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Card #{i + 1} {fc.headingTop || fc.headingAccent ? `— ${fc.headingTop} ${fc.headingAccent}`.trim() : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFeatureCards((l) => l.filter((_, j) => j !== i))}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Remove feature card"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Field label="Eyebrow">
                          <input
                            value={fc.eyebrow}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, eyebrow: e.target.value } : x)))}
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Heading top">
                          <input
                            value={fc.headingTop}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, headingTop: e.target.value } : x)))}
                            placeholder="Why Choose JUUL 1"
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Heading accent">
                          <input
                            value={fc.headingAccent}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, headingAccent: e.target.value } : x)))}
                            placeholder="Virginia Tobacco 5%"
                            className={inputCls}
                          />
                        </Field>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <Field label="Heading tag">
                          <select
                            value={fc.headingTag || "h2"}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, headingTag: e.target.value } : x)))}
                            className={inputCls}
                          >
                            <option value="h2">H2</option>
                            <option value="h3">H3</option>
                            <option value="h4">H4</option>
                          </select>
                        </Field>
                        <Field label="Gradient">
                          <select
                            value={fc.gradient || "orange"}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, gradient: e.target.value } : x)))}
                            className={inputCls}
                          >
                            <option value="orange">Orange</option>
                            <option value="green">Green</option>
                            <option value="blue">Blue</option>
                            <option value="purple">Purple</option>
                            <option value="zinc">Zinc</option>
                          </select>
                        </Field>
                        <Field label="Extras style">
                          <select
                            value={fc.extrasStyle || "checklist"}
                            onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, extrasStyle: e.target.value } : x)))}
                            className={inputCls}
                          >
                            <option value="checklist">Checklist</option>
                            <option value="tiles">Tiles</option>
                            <option value="none">None</option>
                          </select>
                        </Field>
                        <Field label="Flip layout">
                          <div className="flex h-[42px] items-center">
                            <Toggle
                              checked={fc.flip}
                              onChange={(v) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, flip: v } : x)))}
                              label={fc.flip ? "Image left" : "Image right"}
                            />
                          </div>
                        </Field>
                      </div>
                      <Field label="Card Image" hint="Upload a photo or pick one from this product's gallery.">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            {fc.imageUrl ? (
                              <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                <img src={fc.imageUrl} alt="" className="h-full w-full object-contain p-1" />
                                <button
                                  type="button"
                                  onClick={() => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, imageUrl: "" } : x)))}
                                  className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-600 shadow hover:text-rose-600"
                                  aria-label="Remove image"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ) : (
                              <div className="grid h-20 w-20 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                                <ImagePlus size={20} />
                              </div>
                            )}
                            <div className="flex flex-1 flex-col gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                                  <Upload size={14} /> Upload photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      try {
                                        const up = await uploadFile(file);
                                        setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, imageUrl: up.url } : x)));
                                      } catch (err) {
                                        notify(false, err instanceof Error ? err.message : "Upload failed");
                                      }
                                    }}
                                  />
                                </label>
                                <input
                                  value={fc.imageUrl}
                                  onChange={(e) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, imageUrl: e.target.value } : x)))}
                                  placeholder="Or paste image link (optional)"
                                  className={`${inputCls} flex-1`}
                                />
                              </div>
                              {media.some((m) => !m.deleted) && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-medium text-slate-500">Product photos:</span>
                                  {media
                                    .filter((m) => !m.deleted)
                                    .map((m) => {
                                      const picked = fc.imageUrl === m.url;
                                      return (
                                        <button
                                          key={m.key}
                                          type="button"
                                          onClick={() => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, imageUrl: m.url } : x)))}
                                          className={`h-9 w-9 overflow-hidden rounded-lg border-2 bg-white transition ${picked ? "border-emerald-600 ring-2 ring-emerald-500/30" : "border-slate-200 hover:border-slate-400"}`}
                                          title="Use this product photo"
                                        >
                                          <img src={m.url} alt={m.alt || ""} className="h-full w-full object-cover" />
                                        </button>
                                      );
                                    })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </Field>
                      <Field label="Body">
                        <RichText
                          value={fc.body}
                          onChange={(html) => setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, body: html } : x)))}
                          minHeight={90}
                          placeholder="Feature card description..."
                        />
                      </Field>
                      {fc.extrasStyle !== "none" && (
                        <Field label={fc.extrasStyle === "tiles" ? "Highlight Tiles" : "Checklist Points"}>
                          <div className="space-y-2">
                            {parseFeatureExtras(fc.extras).map((row, ri, allRows) => {
                              const updateRows = (nextRows: FeatureExtraRow[]) => {
                                const html = serializeFeatureExtras(nextRows, fc.extrasStyle || "checklist");
                                setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, extras: html } : x)));
                              };
                              return (
                                <div key={ri} className="flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 bg-white p-2">
                                  <select
                                    value={row.color || "green"}
                                    onChange={(e) =>
                                      updateRows(allRows.map((r, rj) => (rj === ri ? { ...r, color: e.target.value } : r)))
                                    }
                                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
                                  >
                                    <option value="green">Green</option>
                                    <option value="zinc">Gray</option>
                                    <option value="orange">Orange</option>
                                    <option value="blue">Blue</option>
                                  </select>
                                  {fc.extrasStyle === "tiles" && (
                                    <input
                                      value={row.title}
                                      onChange={(e) =>
                                        updateRows(allRows.map((r, rj) => (rj === ri ? { ...r, title: e.target.value } : r)))
                                      }
                                      placeholder="Title (e.g. Benzoic Acid)"
                                      className="w-44 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500"
                                    />
                                  )}
                                  <input
                                    value={row.text}
                                    onChange={(e) =>
                                      updateRows(allRows.map((r, rj) => (rj === ri ? { ...r, text: e.target.value } : r)))
                                    }
                                    placeholder={fc.extrasStyle === "tiles" ? "Short description..." : "Bullet point text..."}
                                    className="min-w-[180px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateRows(allRows.filter((_, rj) => rj !== ri))}
                                    className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                    aria-label="Remove item"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => {
                                const cur = parseFeatureExtras(fc.extras);
                                const next = [...cur, { color: fc.extrasStyle === "tiles" ? "zinc" : "green", title: "", text: "" }];
                                const html = serializeFeatureExtras(next, fc.extrasStyle || "checklist");
                                setFeatureCards((l) => l.map((x, j) => (j === i ? { ...x, extras: html } : x)));
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              <Plus size={14} /> {fc.extrasStyle === "tiles" ? "Add info tile" : "Add bullet point"}
                            </button>
                          </div>
                        </Field>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setFeatureCards((l) => [
                        ...l,
                        {
                          eyebrow: "",
                          headingTop: "",
                          headingAccent: "",
                          headingTag: "h2",
                          gradient: "orange",
                          body: "",
                          flip: false,
                          imageUrl: "",
                          extrasStyle: "checklist",
                          extras: "",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
                  >
                    <Plus size={15} /> Add feature card
                  </button>
                </div>
              </Panel>

              {/* Specs */}
              <Panel title="Product Specifications" desc="Only filled specs are shown. Add any extra field below.">
                {(["basics", "device"] as const).map((g) => {
                  const groupSpecs = SPECS.filter((s) => s.group === g && visibleSpecKeys.includes(s.key));
                  if (!groupSpecs.length) return null;
                  return (
                    <div key={g} className="mb-5 last:mb-0">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {g === "basics" ? "Basics" : "Device"}
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {groupSpecs.map((s) => (
                          <div key={s.key} className={s.key === "short_description" ? "sm:col-span-2" : ""}>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-[13px] font-medium text-slate-700">{s.label}</span>
                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-emerald-700" title="Show in Key Product Specifications bar">
                                  <input
                                    type="checkbox"
                                    checked={featuredSpecKeys.includes(s.key)}
                                    onChange={(e) =>
                                      setFeaturedSpecKeys((prev) =>
                                        e.target.checked ? [...new Set([...prev, s.key])] : prev.filter((k) => k !== s.key),
                                      )
                                    }
                                    className="h-3.5 w-3.5 accent-emerald-600"
                                  />
                                  <span>Key spec</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSpecs((x) => ({ ...x, [s.key]: "" }));
                                    setFeaturedSpecKeys((prev) => prev.filter((k) => k !== s.key));
                                    setVisibleSpecKeys((prev) => prev.filter((k) => k !== s.key));
                                  }}
                                  className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                                  aria-label={`Remove ${s.label}`}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </div>
                            <input
                              list={s.presets ? `presets-${s.key}` : undefined}
                              inputMode={s.type === "number" ? "numeric" : undefined}
                              value={specs[s.key] || ""}
                              onChange={(e) => setSpecs((x) => ({ ...x, [s.key]: e.target.value }))}
                              className={inputCls}
                            />
                            {s.presets && (
                              <datalist id={`presets-${s.key}`}>
                                {s.presets.map((p) => <option key={p} value={p} />)}
                              </datalist>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {showNicOptions ? (
                  <div className="mb-5">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Nicotine options</p>
                      {nicotineOptions.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setShowNicOptions(false)}
                          className="text-xs text-slate-400 hover:text-rose-600"
                        >
                          Hide
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {["0mg", "20mg", "30mg", "50mg"].concat(nicotineOptions.filter((n) => !["0mg", "20mg", "30mg", "50mg"].includes(n))).map((n) => {
                        const on = nicotineOptions.includes(n);
                        return (
                          <button
                            type="button"
                            key={n}
                            onClick={() => setNicotineOptions((l) => (on ? l.filter((x) => x !== n) : [...l, n]))}
                            className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${on ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"}`}
                          >
                            {n}
                          </button>
                        );
                      })}
                      <input
                        value={nicDraft}
                        onChange={(e) => setNicDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && nicDraft.trim()) {
                            e.preventDefault();
                            setNicotineOptions((l) => [...new Set([...l, nicDraft.trim()])]);
                            setNicDraft("");
                          }
                        }}
                        placeholder="Other, press Enter"
                        className="w-36 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mb-5">
                    <button
                      type="button"
                      onClick={() => setShowNicOptions(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      <Plus size={14} /> Add nicotine options
                    </button>
                  </div>
                )}

                {ctx.flavors.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Flavours</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ctx.flavors.map((f) => {
                        const on = flavors.includes(f.id);
                        return (
                          <button
                            type="button"
                            key={f.id}
                            onClick={() => setFlavors((l) => (on ? l.filter((x) => x !== f.id) : [...l, f.id]))}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${on ? "bg-emerald-50 text-emerald-700 ring-emerald-300" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"}`}
                          >
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.color || "#94a3b8" }} /> {f.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Extra specs <span className="font-normal normal-case text-slate-400">(pick an icon for each; tick "Key" to show it in the Key specs box next to the price)</span>
                  </p>
                  <div className="space-y-2">
                    {customSpecs.map((c, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600" title="Icon preview">
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: specIconSvg(c.icon, c.name) }} />
                        </span>
                        <select
                          value={c.icon || "auto"}
                          onChange={(e) => setCustomSpecs((l) => l.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))}
                          className={`${inputCls} max-w-[150px] shrink-0`}
                          aria-label="Spec icon"
                          title="Icon shown next to this spec on the product page"
                        >
                          <option value="auto">Auto (from name)</option>
                          {SPEC_ICON_KEYS.map((k) => (
                            <option key={k} value={k}>{SPEC_ICONS[k].label}</option>
                          ))}
                        </select>
                        <input value={c.name} onChange={(e) => setCustomSpecs((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Name, e.g. Mesh coil" className={inputCls} />
                        <input value={c.value} onChange={(e) => setCustomSpecs((l) => l.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder={SPEC_PRESETS.find((ps) => ps.name.toLowerCase() === c.name.trim().toLowerCase())?.hint ?? "Value"} className={inputCls} />
                        <label className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50" title="Show in Key Product Specifications bar">
                          <input
                            type="checkbox"
                            checked={!!c.featured}
                            onChange={(e) => setCustomSpecs((l) => l.map((x, j) => (j === i ? { ...x, featured: e.target.checked } : x)))}
                            className="h-4 w-4 accent-emerald-600"
                          />
                          <span>Key</span>
                        </label>
                        <button type="button" onClick={() => setCustomSpecs((l) => l.filter((_, j) => j !== i))} className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove spec"><Trash2 size={16} /></button>
                      </div>
                    ))}
                    <div className="rounded-lg border border-dashed border-slate-200 p-3">
                      <p className="mb-2 text-xs font-medium text-slate-500">Add a spec (click one, then type its value):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {SPEC_PRESETS.filter((ps) => !customSpecs.some((c) => c.name.trim().toLowerCase() === ps.name.toLowerCase())).map((ps) => (
                          <button
                            type="button"
                            key={ps.name}
                            title={ps.hint}
                            onClick={() => setCustomSpecs((l) => [...l, { name: ps.name, value: "", featured: true, icon: ps.icon }])}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-300"
                          >
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-emerald-600" dangerouslySetInnerHTML={{ __html: specIconSvg(ps.icon, ps.name) }} />
                            {ps.name}
                          </button>
                        ))}
                        <button type="button" onClick={() => setCustomSpecs((l) => [...l, { name: "", value: "", featured: true, icon: "auto" }])} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-300 hover:bg-emerald-50">
                          <Plus size={14} /> Custom spec
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>

              {/* Reviews */}
              <Panel title={`Product Reviews (${reviews.length})`} desc="Customer reviews you received for this product.">
                <div className="space-y-3">
                  {reviews.map((r, i) => (
                    <div key={i} className="space-y-2 rounded-lg border border-slate-200 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input value={r.author} onChange={(e) => setReviews((l) => l.map((x, j) => (j === i ? { ...x, author: e.target.value } : x)))} placeholder="Customer name" className={`${inputCls} max-w-[200px]`} />
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} onClick={() => setReviews((l) => l.map((x, j) => (j === i ? { ...x, rating: n } : x)))} aria-label={`${n} stars`}>
                              <Star size={18} className={n <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                            </button>
                          ))}
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-slate-600">
                          <input type="checkbox" checked={r.verified} onChange={(e) => setReviews((l) => l.map((x, j) => (j === i ? { ...x, verified: e.target.checked } : x)))} className="accent-emerald-600" /> Verified buyer
                        </label>
                        <button type="button" onClick={() => setReviews((l) => l.filter((_, j) => j !== i))} className="ml-auto rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove review"><Trash2 size={16} /></button>
                      </div>
                      <input value={r.title} onChange={(e) => setReviews((l) => l.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Review title" className={inputCls} />
                      <textarea value={r.body} onChange={(e) => setReviews((l) => l.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} placeholder="Review text" rows={2} className={inputCls} />
                    </div>
                  ))}
                  <button type="button" onClick={() => setReviews((l) => [...l, { author: "", rating: 5, title: "", body: "", verified: true }])} className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
                    <Plus size={15} /> Add review
                  </button>
                </div>
              </Panel>

              {/* Page content */}
              <Panel title="Page content" desc="Clean article shown on this product's page: headings, text, tables and images.">
                <HtmlContentField value={contentHtml} onChange={setContentHtml} />
              </Panel>

              {/* SEO */}
              <Panel title="Meta Data (SEO)" desc="How this product can look on Google.">
                <div className="mb-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
                  <p className="truncate text-xs text-slate-500">vappods.ae › products › {handleShown}</p>
                  <p className="mt-0.5 truncate text-lg text-[#1a0dab]">{seoTitleShown}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{seoDescShown}</p>
                </div>
                <div className="space-y-3">
                  <Field label="Page title" hint={`${seoTitle.length}/70 · empty = product title`}>
                    <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Meta description" hint={`${seoDescription.length}/160`}>
                    <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={3} className={inputCls} />
                  </Field>
                  <Field label="URL handle" hint={isNew ? "Empty = made from the title." : "Locked to protect live SEO links. Click Edit only if you plan to add a redirect."}>
                    <SlugInput
                      prefix="/products/"
                      value={handle}
                      onChange={(val) => {
                        setHandleTouched(true);
                        setHandle(slug(val) + (val.endsWith("-") ? "-" : ""));
                      }}
                      placeholder={slug(title)}
                      lockedByDefault={!isNew}
                    />
                  </Field>
                </div>
              </Panel>
            </>
          )}
        </div>

        {/* ---------------- right column ---------------- */}
        <div className="space-y-5">
          <Panel title="Status Section">
            <select value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "DRAFT" | "ARCHIVED")} className={inputCls}>
              <option value="ACTIVE">Active — visible in the store</option>
              <option value="DRAFT">Draft — hidden</option>
              <option value="ARCHIVED">Archived — hidden</option>
            </select>
          </Panel>

          <Panel title="Product Categories" desc="Where the product appears in the shop.">
            {selectedCols.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {selectedCols.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-3 pr-1.5 text-xs font-medium text-emerald-700">
                    {c.title}
                    <button type="button" onClick={() => setCollectionIds((l) => l.filter((x) => x !== c.id))} className="rounded-full p-0.5 hover:bg-emerald-100" aria-label={`Remove ${c.title}`}><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={colQuery} onChange={(e) => setColQuery(e.target.value)} placeholder="Find a collection" className={`${inputCls} pl-8`} />
            </div>
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-slate-100">
              {filteredCols.map((c) => {
                const on = collectionIds.includes(c.id);
                return (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-50">
                    <input type="checkbox" checked={on} onChange={() => setCollectionIds((l) => (on ? l.filter((x) => x !== c.id) : [...l, c.id]))} className="accent-emerald-600" />
                    <span className="flex-1 truncate text-slate-700">{c.title}</span>
                    <span className="text-xs text-slate-400">{c.productCount}</span>
                  </label>
                );
              })}
            </div>
          </Panel>

          <Panel title="Product Brand & Type">
            <div className="space-y-3">
              <Field label="Brand (vendor)"><input value={vendor} onChange={(e) => setVendor(e.target.value)} className={inputCls} /></Field>
              <Field label="Product type"><input value={productType} onChange={(e) => setProductType(e.target.value)} className={inputCls} /></Field>
              <Field label="Tags" hint="Comma separated. Some collections pick products by tag (e.g. IQOS)."><input value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls} /></Field>
            </div>
          </Panel>

          <Panel title={`Frequently bought together (${addons.length})`} desc="Products shown in the Frequently bought together box next to the price (the first 2 in stock are shown). Search and add them here. Leave empty to show matching pods or kits from the same brand automatically.">
            <div className="space-y-2">
              {addons.map((r) => (
                <div key={r.handle} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                  <span className="flex-1 truncate text-slate-700">{r.title}</span>
                  <button type="button" onClick={() => setAddons((l) => l.filter((x) => x.handle !== r.handle))} className="rounded p-0.5 text-slate-400 hover:text-rose-600" aria-label={`Remove ${r.title}`}><X size={14} /></button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  value={addQuery}
                  onChange={(e) => setAddQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      searchAddons();
                    }
                  }}
                  placeholder="Search a product to show in Frequently bought together"
                  className={inputCls}
                />
                <button type="button" onClick={searchAddons} className="rounded-lg bg-slate-900 px-3 text-white hover:bg-slate-700" aria-label="Search">
                  {addBusy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                </button>
              </div>
              {addResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-100">
                  {addResults.map((p) => (
                    <button
                      type="button"
                      key={p.handle}
                      onClick={() => {
                        setAddons((l) => (l.some((x) => x.handle === p.handle) ? l : [...l, p]));
                        setAddResults([]);
                        setAddQuery("");
                      }}
                      className="block w-full truncate px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-emerald-50"
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Panel>

          {more && (
            <Panel title="Related Products" desc="Shown under 'You may also like'. Empty = same category.">
              <div className="space-y-2">
                {related.map((r) => (
                  <div key={r.handle} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                    <span className="flex-1 truncate text-slate-700">{r.title}</span>
                    <button type="button" onClick={() => setRelated((l) => l.filter((x) => x.handle !== r.handle))} className="rounded p-0.5 text-slate-400 hover:text-rose-600" aria-label={`Remove ${r.title}`}><X size={14} /></button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    value={relQuery}
                    onChange={(e) => setRelQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        searchRelated();
                      }
                    }}
                    placeholder="Search products"
                    className={inputCls}
                  />
                  <button type="button" onClick={searchRelated} className="rounded-lg bg-slate-900 px-3 text-white hover:bg-slate-700" aria-label="Search">
                    {relBusy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                  </button>
                </div>
                {relResults.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-100">
                    {relResults.map((p) => (
                      <button
                        type="button"
                        key={p.handle}
                        onClick={() => {
                          setRelated((l) => (l.some((x) => x.handle === p.handle) ? l : [...l, p]));
                          setRelResults([]);
                          setRelQuery("");
                        }}
                        className="block w-full truncate px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-emerald-50"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
          )}

          {!isNew && (
            <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-rose-700">Delete product</h2>
              <p className="mt-1 text-xs text-slate-500">Removes it from the store for good. To hide it for now, set the status to Draft instead.</p>
              {confirmDelete ? (
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={remove} disabled={saving} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">Yes, delete</button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Keep it</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </section>
          )}
        </div>
      </div>

      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl px-4 py-3 text-sm shadow-lg ring-1 ${toast.ok ? "bg-white text-emerald-700 ring-emerald-200" : "bg-white text-rose-600 ring-rose-200"}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

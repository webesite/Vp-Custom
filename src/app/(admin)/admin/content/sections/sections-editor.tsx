"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageOff, Search, X } from "lucide-react";
import { Field, SaveBar, inputCls, useDirty, useSaver } from "../../_components/kit";
import { saveHomeSectionAction } from "../actions";
import type { ProductOptionLite } from "../lib";

interface SectionV {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  badgeText: string;
  productIds: string[];
}

const FRONTEND_ORDER: string[] = [
  "hero",
  "trust-bar",
  "trustBar",
  "shop-by-category",
  "shopByCategory",
  "best-sellers",
  "bestSelling",
  "mostPopular",
  "flash-deals",
  "flashDeals",
  "featured",
  "flavor-teaser",
  "flavorTeaser",
  "juulProducts",
  "features",
  "how-it-works",
  "howItWorks",
  "terea",
  "accessories",
  "tereaHeets",
  "app-integration",
  "appIntegration",
  "happy-clients",
  "happyClients",
  "faq",
  "authorised-dealer",
  "authorisedDealer",
  "featuredBrand",
  "blog-section",
  "blogSection",
];

const orderIndex = (key: string) => {
  const idx = FRONTEND_ORDER.indexOf(key);
  return idx === -1 ? FRONTEND_ORDER.length : idx;
};

const LABEL: Record<string, string> = {
  hero: "Hero",
  "trust-bar": "Trust bar",
  trustBar: "Trust bar",
  "shop-by-category": "Shop by category",
  shopByCategory: "Shop by category",
  "best-sellers": "Best sellers",
  bestSelling: "Best selling",
  mostPopular: "Most popular",
  "flash-deals": "Flash deals",
  flashDeals: "Flash deals",
  featured: "New arrivals / featured",
  "flavor-teaser": "Flavor teaser",
  flavorTeaser: "Flavor teaser",
  juulProducts: "JUUL",
  features: "Features",
  "how-it-works": "How it works",
  howItWorks: "How it works",
  terea: "TEREA",
  accessories: "Accessories",
  tereaHeets: "TEREA / HEETS",
  "app-integration": "App integration",
  appIntegration: "App integration",
  "happy-clients": "Happy clients",
  happyClients: "Happy clients",
  faq: "FAQ",
  "authorised-dealer": "Authorised dealer",
  authorisedDealer: "Authorised dealer",
  featuredBrand: "Featured brand",
  "blog-section": "Blog section",
  blogSection: "Blog section",
};

export function SectionsEditor({ sections, products }: { sections: SectionV[]; products: ProductOptionLite[] }) {
  const sortedInitial = useMemo(
    () => [...sections].sort((a, b) => orderIndex(a.key) - orderIndex(b.key)),
    [sections],
  );
  const [list, setList] = useState(sortedInitial);
  const [open, setOpen] = useState<string | null>(sortedInitial[0]?.id ?? null);
  const [q, setQ] = useState<Record<string, string>>({});
  const { dirty, reset } = useDirty(list);
  const { saving, message, run } = useSaver();
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const patch = (id: string, p: Partial<SectionV>) => setList((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)));

  async function save() {
    const changed = list.filter((s) => JSON.stringify(s) !== JSON.stringify(sections.find((o) => o.id === s.id)));
    await run(async () => {
      for (const s of changed) {
        const r = await saveHomeSectionAction({
          id: s.id,
          key: s.key,
          title: s.title,
          subtitle: s.subtitle,
          badgeText: s.badgeText,
          productIds: s.productIds,
        });
        if (!r.ok) return r;
      }
      return { ok: true, message: `Saved ${changed.length} section(s).` };
    }, reset);
  }

  return (
    <div>
      <div className="space-y-3">
        {list.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center text-sm text-slate-400">
            No home sections configured yet.
          </p>
        )}
        {list.map((s) => {
          const isOpen = open === s.id;
          const term = (q[s.id] || "").toLowerCase();
          const results = term ? products.filter((p) => p.title.toLowerCase().includes(term) && !s.productIds.includes(p.id)).slice(0, 8) : [];
          return (
            <section key={s.id} className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left">
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-800">{s.title || LABEL[s.key] || s.key}</span>
                  <span className="block text-xs text-slate-400">
                    {LABEL[s.key] || s.key} · {s.productIds.length} products
                  </span>
                </span>
                <ChevronDown size={18} className={`text-slate-400 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="space-y-4 border-t border-slate-100 p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Title">
                      <input value={s.title} onChange={(e) => patch(s.id, { title: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Badge">
                      <input value={s.badgeText} onChange={(e) => patch(s.id, { badgeText: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Subtitle" className="sm:col-span-2">
                      <textarea rows={2} value={s.subtitle} onChange={(e) => patch(s.id, { subtitle: e.target.value })} className={inputCls} />
                    </Field>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium text-slate-600">Products (in this order)</p>
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {s.productIds.map((pid, i) => {
                        const p = byId.get(pid);
                        return (
                          <li key={pid} className="flex items-center gap-3 px-3 py-2">
                            {p?.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image} alt="" className="h-9 w-9 rounded border border-slate-200 object-cover" />
                            ) : (
                              <span className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-300">
                                <ImageOff size={14} />
                              </span>
                            )}
                            <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{p?.title || "(removed product)"}</span>
                            {p && p.status !== "ACTIVE" && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                                hidden ({p.status.toLowerCase()})
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => {
                                const n = [...s.productIds];
                                [n[i - 1], n[i]] = [n[i], n[i - 1]];
                                patch(s.id, { productIds: n });
                              }}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                              aria-label="Move up"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={i === s.productIds.length - 1}
                              onClick={() => {
                                const n = [...s.productIds];
                                [n[i + 1], n[i]] = [n[i], n[i + 1]];
                                patch(s.id, { productIds: n });
                              }}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                              aria-label="Move down"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => patch(s.id, { productIds: s.productIds.filter((x) => x !== pid) })}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label="Remove"
                            >
                              <X size={14} />
                            </button>
                          </li>
                        );
                      })}
                      {!s.productIds.length && <li className="px-3 py-4 text-center text-sm text-slate-400">No products yet.</li>}
                    </ul>
                    <div className="relative mt-2">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        value={q[s.id] || ""}
                        onChange={(e) => setQ((x) => ({ ...x, [s.id]: e.target.value }))}
                        placeholder="Add a product — type its name"
                        className={`${inputCls} pl-9`}
                      />
                    </div>
                    {results.length > 0 && (
                      <div className="mt-1 overflow-hidden rounded-lg border border-slate-200">
                        {results.map((p) => (
                          <button
                            type="button"
                            key={p.id}
                            onClick={() => {
                              patch(s.id, { productIds: [...s.productIds, p.id] });
                              setQ((x) => ({ ...x, [s.id]: "" }));
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-emerald-50"
                          >
                            <span className="flex-1 truncate">{p.title}</span>
                            {p.status !== "ACTIVE" && <span className="text-[10px] text-slate-400">{p.status.toLowerCase()}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} message={message} />
    </div>
  );
}

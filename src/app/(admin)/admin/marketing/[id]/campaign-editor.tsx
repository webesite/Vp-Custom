"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, CalendarClock, Loader2, Monitor, Pause, Play, Plus, Save, Search, Send, Smartphone, Users, X } from "lucide-react";
import { inputCls } from "../../_components/kit";
import { RichText } from "../../_components/rich-text";
import {
  audienceCountAction,
  launchCampaignAction,
  pauseCampaignAction,
  previewCampaignAction,
  saveCampaignAction,
  searchProductsAction,
  sendCampaignTestAction,
} from "../actions";
import type { Audience, CampaignFull, CampaignStats, ProductCard } from "../lib";
import { STATUS_STYLE } from "../marketing-client";

const thumb = (src: string) =>
  src && (src.startsWith("/media/") || src.startsWith("/images/")) ? `/_next/image?url=${encodeURIComponent(src)}&w=96&q=75` : src;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

const AUDIENCES: { type: Audience["type"]; label: string }[] = [
  { type: "all", label: "All subscribers" },
  { type: "buyers", label: "Subscribers who ordered" },
  { type: "repeat", label: "Repeat buyers (2+ orders)" },
  { type: "no_orders", label: "No order yet" },
  { type: "city", label: "Ordered to one Emirate" },
  { type: "brand", label: "Bought a brand" },
  { type: "inactive", label: "No order for a while" },
];

export function CampaignEditor(p: {
  initial: CampaignFull;
  stats: CampaignStats;
  ready: boolean;
  dailyLimit: number;
  initialProducts: ProductCard[];
  cities: string[];
  brands: string[];
}) {
  const router = useRouter();
  const locked = p.initial.status === "sending" || p.initial.status === "sent";
  const [c, setC] = useState(p.initial);
  const [products, setProducts] = useState<ProductCard[]>(p.initialProducts);
  const [saved, setSaved] = useState(JSON.stringify(p.initial));
  const [preview, setPreview] = useState("");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [count, setCount] = useState<number | null>(null);
  const [testTo, setTestTo] = useState("");
  const [when, setWhen] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ProductCard[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dirty = JSON.stringify(c) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const set = (patch: Partial<CampaignFull>) => setC((x) => ({ ...x, ...patch }));

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await previewCampaignAction(c);
      if (r.ok && r.html) setPreview(r.html);
    }, 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [c]);
  useEffect(() => {
    audienceCountAction(c.audience).then((r) => setCount(r.ok ? (r.count ?? 0) : null));
  }, [c.audience]);
  useEffect(() => {
    const t = setTimeout(() => searchProductsAction(q).then(setFound), 250);
    return () => clearTimeout(t);
  }, [q]);

  function run(kind: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) {
    setBusy(kind);
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) || "" });
      setBusy("");
      if (r.ok) after?.();
    });
  }

  const save = (after?: () => void) =>
    run("save", () => saveCampaignAction(c), () => {
      setSaved(JSON.stringify(c));
      after?.();
    });

  const addProduct = (x: ProductCard) => {
    if (c.products.includes(x.id) || c.products.length >= 12) return;
    set({ products: [...c.products, x.id] });
    setProducts((l) => [...l, x]);
  };
  const removeProduct = (id: string) => {
    set({ products: c.products.filter((x) => x !== id) });
    setProducts((l) => l.filter((x) => x.id !== id));
  };

  const a = c.audience;
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm">
        <Link href="/admin/marketing" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Back">
          <ArrowLeft size={18} />
        </Link>
        <input
          value={c.name}
          onChange={(e) => set({ name: e.target.value })}
          disabled={locked}
          className="min-w-[200px] flex-1 rounded-lg border border-transparent px-2 py-1 text-lg font-bold text-slate-800 outline-none hover:border-slate-200 focus:border-violet-400 disabled:bg-transparent"
          aria-label="Campaign name"
        />
        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[c.status] || "bg-slate-100 text-slate-600"}`}>
          {c.status}
        </span>
        {!locked && (
          <button
            type="button"
            onClick={() => save()}
            disabled={pending || !dirty}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy === "save" ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {dirty ? "Save" : "Saved"}
          </button>
        )}
      </section>

      {(p.stats.total > 0 || locked) && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Audience", p.stats.total],
            ["Sent", p.stats.sent],
            ["Waiting", p.stats.queued],
            ["Opened", `${p.stats.opened} · ${pct(p.stats.opened, p.stats.sent)}`],
            ["Clicked", `${p.stats.clicked} · ${pct(p.stats.clicked, p.stats.sent)}`],
          ].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">{l}</p>
              <p className="mt-1 text-xl font-bold text-slate-800">{v}</p>
            </div>
          ))}
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Subject (what people see in the inbox)</span>
            <input
              value={c.subject}
              onChange={(e) => set({ subject: e.target.value })}
              disabled={locked}
              maxLength={200}
              className={inputCls}
              placeholder="e.g. New flavours just landed"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Preview line (small grey text after the subject)</span>
            <input value={c.preheader} onChange={(e) => set({ preheader: e.target.value })} disabled={locked} maxLength={200} className={inputCls} />
          </label>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Message</span>
            {locked ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                This campaign was sent; duplicate it to send a new version.
              </div>
            ) : (
              <RichText value={c.body} onChange={(html) => set({ body: html })} minHeight={200} />
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Products in the email (up to 12)</span>
            {products.length > 0 && (
              <ul className="mb-2 grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
                {products.map((x) => (
                  <li key={x.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.image ? <img src={thumb(x.image)} alt="" className="h-10 w-10 rounded-lg object-contain" /> : <span className="h-10 w-10 rounded-lg bg-slate-100" />}
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{x.title}</span>
                    {!locked && (
                      <button
                        type="button"
                        onClick={() => removeProduct(x.id)}
                        className="grid h-7 w-7 place-items-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!locked && (
              <div className="rounded-xl border border-slate-200 p-2">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search a product to add…"
                    className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-2 text-sm outline-none focus:border-violet-400"
                  />
                </div>
                <ul className="mt-2 max-h-52 list-none overflow-y-auto">
                  {found
                    .filter((x) => !c.products.includes(x.id))
                    .map((x) => (
                      <li key={x.id}>
                        <button type="button" onClick={() => addProduct(x)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {x.image ? <img src={thumb(x.image)} alt="" className="h-8 w-8 rounded object-contain" /> : <span className="h-8 w-8 rounded bg-slate-100" />}
                          <span className="min-w-0 flex-1 truncate">{x.title}</span>
                          <span className="text-xs text-slate-500">AED {x.price.toFixed(2)}</span>
                          <Plus size={14} className="text-violet-600" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Button text (optional)</span>
              <input value={c.buttonText} onChange={(e) => set({ buttonText: e.target.value })} disabled={locked} maxLength={60} className={inputCls} placeholder="Shop now" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Button link</span>
              <input
                value={c.buttonUrl}
                onChange={(e) => set({ buttonUrl: e.target.value })}
                disabled={locked}
                maxLength={500}
                className={inputCls}
                placeholder="/collections/disposable-vape"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <span className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-slate-700">
              <Users size={15} /> Who gets it
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={a.type}
                disabled={locked}
                onChange={(e) => set({ audience: { type: e.target.value } as Audience })}
                className={inputCls}
              >
                {AUDIENCES.map((x) => (
                  <option key={x.type} value={x.type}>
                    {x.label}
                  </option>
                ))}
              </select>
              {a.type === "city" && (
                <select value={a.city} disabled={locked} onChange={(e) => set({ audience: { type: "city", city: e.target.value } })} className={inputCls}>
                  <option value="">Choose…</option>
                  {p.cities.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              )}
              {a.type === "brand" && (
                <select value={a.brand} disabled={locked} onChange={(e) => set({ audience: { type: "brand", brand: e.target.value } })} className={inputCls}>
                  <option value="">Choose…</option>
                  {p.brands.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              )}
              {a.type === "inactive" && (
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  No order for
                  <input
                    type="number"
                    min={7}
                    value={a.days}
                    disabled={locked}
                    onChange={(e) => set({ audience: { type: "inactive", days: parseInt(e.target.value || "60", 10) } })}
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1.5"
                  />
                  days
                </label>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {count === null ? "…" : <b>{count}</b>} subscriber{count === 1 ? "" : "s"}{" "}
              {count !== null && count > p.dailyLimit && (
                <span className="text-amber-700">
                  · sent over {Math.ceil(count / p.dailyLimit)} days (daily limit {p.dailyLimit})
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <input
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="Test to email…"
              className="h-9 w-48 rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-violet-400"
            />
            <button
              type="button"
              onClick={() => run("test", () => sendCampaignTestAction(c, testTo))}
              disabled={pending}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 disabled:opacity-50"
            >
              {busy === "test" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send test
            </button>
          </div>

          {!locked && (
            <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-3">
              {!p.ready && <p className="text-xs text-amber-700">Sending is not switched on yet (Email marketing → Settings). You can still save and send tests.</p>}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pending || !p.ready || !count}
                  onClick={() => {
                    if (!window.confirm(`Send “${c.subject}” to ${count} subscriber${count === 1 ? "" : "s"}?`)) return;
                    run("save", () => saveCampaignAction(c), () => {
                      setSaved(JSON.stringify(c));
                      run("send", () => launchCampaignAction(c.id, null), () => router.refresh());
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busy === "send" ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send now
                </button>
                <span className="text-xs text-slate-400">or</span>
                <input
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-2 text-sm"
                  aria-label="Send at (your computer's time)"
                />
                <button
                  type="button"
                  disabled={pending || !p.ready || !when || !count}
                  onClick={() =>
                    run("save", () => saveCampaignAction(c), () => {
                      setSaved(JSON.stringify(c));
                      run("send", () => launchCampaignAction(c.id, new Date(when).toISOString()), () => router.refresh());
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50 disabled:opacity-50"
                >
                  <CalendarClock size={15} /> Schedule
                </button>
              </div>
            </div>
          )}
          {(c.status === "sending" || c.status === "paused" || c.status === "scheduled") && (
            <button
              type="button"
              onClick={() => run("pause", () => pauseCampaignAction(c.id, c.status !== "paused"), () => router.refresh())}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
            >
              {c.status === "paused" ? <Play size={14} /> : <Pause size={14} />} {c.status === "paused" ? "Resume sending" : "Pause sending"}
            </button>
          )}
          {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{msg.text}</p>}
        </section>

        <section className="flex min-h-[680px] flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Preview</span>
            <span className="truncate text-xs text-slate-400">{c.subject ? `Subject: ${c.subject}` : ""}</span>
            <span className="flex-1" />
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              className={`grid h-8 w-8 place-items-center rounded-md ${device === "desktop" ? "bg-violet-100 text-violet-700" : "text-slate-500 hover:bg-slate-100"}`}
              aria-label="Desktop"
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              onClick={() => setDevice("phone")}
              className={`grid h-8 w-8 place-items-center rounded-md ${device === "phone" ? "bg-violet-100 text-violet-700" : "text-slate-500 hover:bg-slate-100"}`}
              aria-label="Phone"
            >
              <Smartphone size={15} />
            </button>
          </div>
          <div className="flex flex-1 justify-center bg-slate-100 p-3">
            {preview ? (
              <iframe
                title="Campaign preview"
                srcDoc={preview}
                sandbox="allow-same-origin"
                className={`h-full min-h-[640px] rounded-lg border border-slate-200 bg-white ${device === "phone" ? "w-[380px]" : "w-full"}`}
              />
            ) : (
              <p className="self-center text-sm text-slate-400">
                <Loader2 size={16} className="mr-2 inline animate-spin" />
                Building preview…
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

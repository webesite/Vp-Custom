import Link from "next/link";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { PageHeader } from "../_components/ui";
import { HUGE_KB, LARGE_KB, SMALL_KB, listMedia, mediaCounts, productsWithPhotos, type MediaSize, type MediaSort } from "./data";
import { MediaGrid } from "./media-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: `Media | ${ADMIN_BRAND.adminTitle}` };

const PER_PAGE = 96;

export default async function FilesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await guard();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 80);
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const missing = sp.alt === "missing";
  const size = (["large", "huge", "small"].includes(sp.size || "") ? sp.size : "") as MediaSize;
  const sort = (["old", "big", "small"].includes(sp.sort || "") ? sp.sort : "new") as MediaSort;
  const product = (sp.product || "").replace(/\D/g, "").slice(0, 20);

  const [{ rows, total }, counts, products] = await Promise.all([
    listMedia({ q, missingAlt: missing, size, productId: product, sort, page, perPage: PER_PAGE }),
    mediaCounts(),
    productsWithPhotos(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (over: Record<string, string | number>) => {
    const v: Record<string, string | number> = { q, alt: missing ? "missing" : "", size, sort: sort === "new" ? "" : sort, product, page: 1, ...over };
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) if (val && !(k === "page" && Number(val) <= 1)) p.set(k, String(val));
    const s = p.toString();
    return `/admin/files${s ? `?${s}` : ""}`;
  };
  const chips: { label: string; n: number; on: boolean; to: Record<string, string>; tone: string }[] = [
    { label: "All images", n: counts.all, on: !size && !missing, to: { size: "", alt: "" }, tone: "from-teal-50" },
    { label: `Large (over ${LARGE_KB} KB)`, n: counts.large, on: size === "large", to: { size: "large", alt: "" }, tone: "from-amber-50" },
    { label: `Very large (over ${HUGE_KB} KB)`, n: counts.huge, on: size === "huge", to: { size: "huge", alt: "" }, tone: "from-rose-50" },
    { label: `Small (under ${SMALL_KB} KB)`, n: counts.small, on: size === "small", to: { size: "small", alt: "" }, tone: "from-emerald-50" },
    { label: "Without alt text", n: counts.noAlt, on: missing, to: { alt: "missing", size: "" }, tone: "from-sky-50" },
  ];
  const sel = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

  return (
    <>
      <PageHeader
        title="Media library"
        subtitle={`${counts.all} images on your server · ${(counts.totalBytes / 1024 / 1024).toFixed(1)} MB in total. Each card shows size, pixels, shape and date; crop with the ✂ button; type the alt text under the image (Google reads it).`}
      />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
        {chips.map((c) => (
          <Link key={c.label} href={href(c.to)} className={`rounded-2xl border border-slate-100 bg-gradient-to-br ${c.tone} to-white p-3 shadow-sm transition hover:-translate-y-0.5 ${c.on ? "ring-2 ring-emerald-500" : ""}`}>
            <span className="block text-xl font-bold text-slate-900">{c.n}</span>
            <span className="block truncate text-xs text-slate-500">{c.label}</span>
          </Link>
        ))}
      </div>
      <form action="/admin/files" className="mb-4 grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm md:grid-cols-[1fr_260px_170px_auto]">
        {missing && <input type="hidden" name="alt" value="missing" />}
        {size && <input type="hidden" name="size" value={size} />}
        <input name="q" defaultValue={q} placeholder="Search by file name or alt text" className={sel} />
        <select name="product" defaultValue={product} className={sel} aria-label="Product">
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.status === "ACTIVE" ? "" : "(draft) "}{p.title}</option>
          ))}
        </select>
        <select name="sort" defaultValue={sort === "new" ? "" : sort} className={sel} aria-label="Sort">
          <option value="">Newest first</option>
          <option value="old">Oldest first</option>
          <option value="big">Largest file first</option>
          <option value="small">Smallest file first</option>
        </select>
        <div className="flex gap-2">
          <button className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white">Apply</button>
          <Link href="/admin/files" className="rounded-lg px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">Reset</Link>
        </div>
      </form>
      <MediaGrid
        missingCount={counts.noAlt}
        files={rows.map((r) => ({
          id: r.id,
          url: r.url,
          alt: r.alt,
          width: r.width,
          height: r.height,
          kb: r.bytes != null ? Math.round(r.bytes / 1024) : null,
          date: r.createdAt,
          product: r.product,
        }))}
      />
      {total === 0 && <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">No images match these filters.</p>}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>Page {page} of {pages} · {total} images</span>
          <div className="flex gap-2">
            <Link href={href({ page: page - 1 })} aria-disabled={page <= 1} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>Previous</Link>
            <Link href={href({ page: page + 1 })} aria-disabled={page >= pages} className={`rounded-lg px-3 py-1.5 ring-1 ring-slate-200 ${page >= pages ? "pointer-events-none opacity-40" : "hover:bg-slate-100"}`}>Next</Link>
          </div>
        </div>
      )}
    </>
  );
}

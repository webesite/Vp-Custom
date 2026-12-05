import Link from "next/link";
import { notFound } from "next/navigation";
import { guard } from "@/lib/admin/guard";
import { metaobjectDefinitionByType, listMetaobjects } from "@/lib/admin/metaobjects";
import { Notice, load, sp1, fmtDate, type SP } from "@/components/admin/ui";
import { Card, PageHeader } from "../../_components/ui";

export const metadata = { title: "Metaobject entries" };

export default async function MetaobjectTypePage({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: SP }) {
  await guard();
  const type = decodeURIComponent((await params).type);
  const sp = await searchParams;
  const q = sp1(sp.q);
  const def = await load(() => metaobjectDefinitionByType(type));
  if (!def.data && !def.error) notFound();
  const list = def.data ? await load(() => listMetaobjects(type, { query: q || undefined, after: sp1(sp.after) || null })) : { data: null, error: null };
  const base = `/admin/metaobjects/${encodeURIComponent(type)}`;
  const preview = def.data?.fields.filter((f) => f.key !== def.data?.displayNameKey && /text|number|rating|boolean/.test(f.type)).slice(0, 2) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader
        title={def.data?.name ?? type}
        subtitle={`Metaobject type: ${type}`}
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/metaobjects"
              className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              ← Metaobjects
            </Link>
            <Link
              href={`${base}/new`}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Add entry
            </Link>
          </div>
        }
      />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || def.error || list.error || undefined} />

      <form action={base} method="get" className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search entries…"
          className="h-10 w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        <button
          type="submit"
          className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Search
        </button>
      </form>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Entry</th>
                {preview.map((f) => (
                  <th key={f.key} className="px-4 py-3">
                    {f.name}
                  </th>
                ))}
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.data?.rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`${base}/${r.id.split("/").pop()}`} className="font-semibold text-emerald-700 hover:underline">
                      {r.displayName}
                    </Link>
                    <div className="font-mono text-xs text-slate-400">{r.handle}</div>
                  </td>
                  {preview.map((f) => (
                    <td key={f.key} className="px-4 py-3 text-xs text-slate-500">
                      {(r.fields[f.key]?.value ?? "").slice(0, 80)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-xs text-slate-500">{fmtDate(r.updatedAt)}</td>
                </tr>
              ))}
              {list.data && !list.data.rows.length && (
                <tr>
                  <td colSpan={preview.length + 2} className="px-4 py-8 text-center text-sm text-slate-400">
                    No entries.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {list.data?.pageInfo.hasNextPage && list.data.pageInfo.endCursor && (
        <div className="flex justify-end">
          <Link
            href={`${base}?${new URLSearchParams({ ...(q ? { q } : {}), after: list.data.pageInfo.endCursor })}`}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Next →
          </Link>
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { guard } from "@/lib/admin/guard";
import { metaobjectDefinitions } from "@/lib/admin/metaobjects";
import { Notice, load, sp1, type SP } from "@/components/admin/ui";
import { Card, PageHeader } from "../_components/ui";

export const metadata = { title: "Metaobjects" };

export default async function MetaobjectsPage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const { data, error } = await load(metaobjectDefinitions);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Metaobjects"
        subtitle="Reviews, FAQs, specs, feature cards and other structured content used by the theme sections."
      />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || error || undefined} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Definition</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Fields</th>
                <th className="px-4 py-3 text-right">Entries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    <Link href={`/admin/metaobjects/${encodeURIComponent(d.type)}`} className="text-emerald-700 hover:underline">
                      {d.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{d.type}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{d.fields.map((f) => f.name).join(", ")}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-700">{d.count}</td>
                </tr>
              ))}
              {data && !data.length && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-400">
                    No metaobject definitions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

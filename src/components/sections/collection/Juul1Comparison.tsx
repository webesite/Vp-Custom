import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields } from "@/lib/data/site-config";

/** sections/juul1-comparison.liquid */
export default async function Juul1Comparison({ section, ctx }: SectionProps) {
  const s = section.settings;
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const vm = colIdNum ? await getCollectionVmMetafields(colIdNum) : {};
  const vmComp = (vm.comparison && typeof vm.comparison === "object" ? vm.comparison : null) as {
    heading?: string;
    featureLabel?: string;
    col1Title?: string;
    col2Title?: string;
    rows?: { feature?: string; value1?: string; value2?: string }[];
  } | null;

  const heading = vmComp?.heading?.trim() || str(s, "heading");
  const featureLabel = vmComp?.featureLabel?.trim() || str(s, "feature_label");
  const col1Title = vmComp?.col1Title?.trim() || str(s, "col_1_title");
  const col2Title = vmComp?.col2Title?.trim() || str(s, "col_2_title");
  const rows = vmComp?.rows?.length
    ? vmComp.rows.map((r, i) => ({
        id: `vm-cmp-${i}`,
        feature: String(r.feature ?? ""),
        value1: String(r.value1 ?? ""),
        value2: String(r.value2 ?? ""),
      }))
    : orderedBlocks(section).map((b) => ({
        id: b.id,
        feature: str(b.settings, "feature"),
        value1: str(b.settings, "value_1"),
        value2: str(b.settings, "value_2"),
      }));

  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900">
      <div className="max-w-7xl mx-auto px-6">
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-8 md:p-12 sm:rounded-[2.5rem]">
          <div className="flex flex-col items-center text-center gap-3 mb-8 sm:flex-row sm:items-center sm:text-left">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /></svg>
            <h2 className="text-2xl sm:text-3xl font-black">{heading}</h2>
          </div>

          <div className="sm:hidden space-y-4">
            {rows.map((b) => (
              <div key={b.id} className="rounded-2xl border border-zinc-200 overflow-hidden">
                <p className="px-4 py-3 font-bold text-zinc-900 bg-zinc-50 border-b border-zinc-100 text-center">{b.feature}</p>
                <div className="divide-y divide-zinc-100">
                  <div className="flex flex-col items-center text-center gap-1 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wide text-zinc-400">{col1Title}</span>
                    <span className="text-sm font-semibold text-zinc-700">{b.value1}</span>
                  </div>
                  <div className="flex flex-col items-center text-center gap-1 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wide text-zinc-400">{col2Title}</span>
                    <span className="text-sm text-zinc-500">{b.value2}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block relative">
            <div className="overflow-x-auto rounded-[2rem] border border-zinc-200 bg-white">
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="p-6 font-bold">{featureLabel}</th>
                    <th className="p-6 font-bold">{col1Title}</th>
                    <th className="p-6 font-bold">{col2Title}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id} className="border-b last:border-0 border-zinc-100">
                      <td className="p-6 font-semibold text-zinc-900">{b.feature}</td>
                      <td className="p-6 text-zinc-600">{b.value1}</td>
                      <td className="p-6 text-zinc-600">{b.value2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-[2rem] bg-gradient-to-l from-white to-transparent lg:hidden" aria-hidden="true"></div>
          </div>
        </div>
      </div>
    </section>
  );
}

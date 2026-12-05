import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields } from "@/lib/data/site-config";
import { RawSetting } from "@/components/ui/RichText";

const ICONS = [
  <svg key="0" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>,
  <svg key="1" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></svg>,
  <svg key="2" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v12" /><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></svg>,
  <svg key="3" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>,
];

/** sections/juul1-authenticity.liquid */
export default async function Juul1Authenticity({ section, ctx }: SectionProps) {
  const s = section.settings;
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const vm = colIdNum ? await getCollectionVmMetafields(colIdNum) : {};
  const vmAuth = (vm.authenticity && typeof vm.authenticity === "object" ? vm.authenticity : null) as {
    protectedHeading?: string;
    protectedText?: string;
    identifyHeading?: string;
    points?: { title?: string; text?: string }[];
  } | null;

  const protectedHeading = vmAuth?.protectedHeading?.trim() || str(s, "protected_heading");
  const protectedText = vmAuth?.protectedText?.trim() || str(s, "protected_text");
  const identifyHeading = vmAuth?.identifyHeading?.trim() || str(s, "identify_heading");
  const points = vmAuth?.points?.length
    ? vmAuth.points.map((p, i) => ({ id: `vm-auth-${i}`, title: String(p.title ?? ""), text: String(p.text ?? "") }))
    : orderedBlocks(section).map((b) => ({ id: b.id, title: str(b.settings, "title"), text: str(b.settings, "text") }));

  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900">
      <div className="max-w-7xl mx-auto px-6 space-y-10 sm:space-y-16">
        <div className="py-6 sm:p-8 md:p-12 sm:rounded-[2.5rem] sm:border flex flex-col md:flex-row items-center gap-6 md:gap-10 bg-brand/5 sm:bg-brand/10 border-brand/20">
          <svg className="w-16 h-16 md:w-24 md:h-24 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>
          <div className="w-full text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-black mb-4">{protectedHeading}</h2>
            <p className="text-sm sm:text-base md:text-lg leading-relaxed text-zinc-700">
              <RawSetting html={protectedText} />
            </p>
          </div>
        </div>

        <div className="py-6 sm:p-8 md:p-12 sm:rounded-[2.5rem] sm:border sm:bg-white border-zinc-200">
          <div className="flex flex-col items-center text-center gap-3 mb-8 sm:flex-row sm:items-center sm:text-left">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
            <h2 className="text-2xl sm:text-3xl font-black">{identifyHeading}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {points.map((b, i) => (
              <div key={b.id} className="p-4 sm:p-6 rounded-2xl border flex flex-col items-center text-center gap-3 sm:flex-row sm:items-start sm:text-left sm:gap-4 bg-white sm:bg-zinc-50 border-zinc-200">
                <div className="text-success shrink-0 sm:mt-1">{ICONS[i % 4]}</div>
                <div className="w-full sm:w-auto sm:flex-1">
                  <h4 className="text-xl font-bold mb-2">{b.title}</h4>
                  <p className="text-sm text-zinc-600"><RawSetting html={b.text} /></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

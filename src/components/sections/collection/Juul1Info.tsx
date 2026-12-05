import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getT } from "@/lib/theme/i18n";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields } from "@/lib/data/site-config";
import { ReadMore } from "@/components/ui/ReadMore";

/** Liquid `newline_to_br | split: '<br />'` then `strip` / skip blanks. */
export const splitLines = (v: string) => v.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

/** sections/juul1-info.liquid */
export default async function Juul1Info({ section, ctx }: SectionProps) {
  const s = section.settings;
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const [t, vm] = await Promise.all([
    getT(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const vmInfo = (vm.info && typeof vm.info === "object" ? vm.info : null) as { guideHeading?: string; guideBody?: string } | null;
  const GuideTag = (str(s, "guide_heading_tag") || "h2") as "h2";
  const OfferTag = (str(s, "offer_heading_tag") || "h2") as "h2";
  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900">
      <div className="max-w-7xl mx-auto px-6 space-y-16">
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-8 md:p-12 sm:rounded-[2.5rem]">
          <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></svg>
            <GuideTag className="text-2xl sm:text-3xl font-black">{vmInfo?.guideHeading?.trim() || str(s, "guide_heading")}</GuideTag>
          </div>
          <div className="space-y-3 sm:space-y-6 text-center sm:text-left" data-j1-readmore>
            <ReadMore
              contentClass="relative overflow-hidden max-h-56 sm:max-h-none space-y-6 text-sm sm:text-base md:text-lg leading-relaxed text-zinc-600 [&_strong]:text-zinc-900 [&_strong]:font-bold [&_a]:text-brand [&_a]:underline"
              html={vmInfo?.guideBody?.trim() || vmSubtitle || str(s, "guide_body")}
              fadeClass="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent sm:hidden"
              buttonClass="sm:hidden text-sm font-bold text-brand cursor-pointer"
              moreLabel={t("general.read_more")}
              lessLabel={t("general.read_less")}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-8 md:p-12 sm:rounded-[2.5rem]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
                <svg className="w-6 h-6 sm:w-8 sm:h-8 text-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" /><circle cx="12" cy="8" r="6" /></svg>
                <OfferTag className="text-2xl sm:text-3xl font-black">{str(s, "offer_heading")}</OfferTag>
              </div>
              <ul className="space-y-4">
                {splitLines(str(s, "offer_items")).map((item, i) => (
                  <li key={i} className="flex items-center justify-center gap-3 sm:justify-start">
                    <svg className="w-6 h-6 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
                    <span className="text-sm sm:text-base md:text-lg text-zinc-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-6 sm:p-8 rounded-[2rem] border text-center bg-zinc-50 border-zinc-200">
              <svg className="w-16 h-16 text-success mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>
              <h3 className="text-2xl font-bold mb-2">{str(s, "offer_subheading")}</h3>
              <p className="text-zinc-600">{str(s, "offer_subtext")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

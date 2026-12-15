import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { ShopGuideIcon } from "./ShopGuideIcon";
import { splitLines } from "./Juul1Info";

const CARD = "rounded-3xl border border-zinc-200 bg-white py-8 px-5 sm:p-8 md:p-12 sm:rounded-[2.5rem]";

/** sections/shop-guide.liquid */
export default async function ShopGuide({ section, ctx }: SectionProps) {
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const [siteSettings, vm] = await Promise.all([
    getSiteSettings(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const flavorFamilies = siteSettings.collectionPage?.flavorFamilies ?? [];
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const vmGuideCards = Array.isArray(vm.guide_cards)
    ? (vm.guide_cards as {
        heading?: string;
        content?: string;
        feature1Title?: string;
        feature1Text?: string;
        feature2Title?: string;
        feature2Text?: string;
        feature3Title?: string;
        feature3Text?: string;
      }[]).filter((g) => g?.heading || g?.content)
    : [];
  const vmShopComp = (vm.shop_comparison && typeof vm.shop_comparison === "object" ? vm.shop_comparison : null) as {
    heading?: string;
    intro?: string;
    colFeature?: string;
    colOne?: string;
    colTwo?: string;
    rows?: { feature?: string; value1?: string; value2?: string }[];
  } | null;
  const vmWhyUs = (vm.why_us && typeof vm.why_us === "object" ? vm.why_us : null) as {
    heading?: string;
    bullets?: string[];
    sideTitle?: string;
    sideText?: string;
  } | null;
  // Liquid `{% cycle '', 'bg-zinc-50/50' %}` keeps one counter for the whole render.
  let cycle = 0;
  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900 text-left">
      <div className="max-w-7xl mx-auto px-6 space-y-10 sm:space-y-16">
        {vmGuideCards.length > 0 &&
          vmGuideCards.map((gc, idx) => {
            const feats = [
              { title: gc.feature1Title, text: gc.feature1Text },
              { title: gc.feature2Title, text: gc.feature2Text },
              { title: gc.feature3Title, text: gc.feature3Text },
            ].filter((f) => f.title?.trim());
            return (
              <div key={`vm-gc-${idx}`} className={`${CARD} text-center sm:text-left`}>
                <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
                  <ShopGuideIcon icon="book" />
                  <h2 className="text-2xl sm:text-3xl font-black text-zinc-950">{gc.heading ?? ""}</h2>
                </div>
                <div className="space-y-6 text-sm sm:text-lg leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: gc.content ?? "" }} />
                {feats.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
                    {feats.map((f, fi) => (
                      <div key={fi} className="p-5 rounded-2xl border bg-zinc-50 border-zinc-200">
                        <h4 className="font-bold text-sm mb-2 text-success">{f.title}</h4>
                        <p className="text-xs leading-relaxed text-zinc-600">{f.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        {orderedBlocks(section).map((b) => {
          const bs = b.settings;
          if (b.type === "guide_card") {
            if (vmGuideCards.length > 0) return null;
            // the collection header is the page's only H1, so guide headings stop at H2
            const H = (str(bs, "heading_tag") === "h3" ? "h3" : "h2") as "h2" | "h3";
            const features = [1, 2, 3].filter((n) => str(bs, `feature${n}_title`));
            return (
              <div key={b.id} className={`${CARD} text-center sm:text-left`}>
                <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
                  <ShopGuideIcon icon={str(bs, "icon")} />
                  <H className="text-2xl sm:text-3xl font-black text-zinc-950">{str(bs, "heading")}</H>
                </div>
                <div className="space-y-6 text-sm sm:text-lg leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: str(bs, "content") }} />
                {features.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
                    {features.map((n) => (
                      <div key={n} className="p-5 rounded-2xl border bg-zinc-50 border-zinc-200">
                        <h4 className="font-bold text-sm mb-2 text-success">{str(bs, `feature${n}_title`)}</h4>
                        <p className="text-xs leading-relaxed text-zinc-600">{str(bs, `feature${n}_text`)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          if (b.type === "comparison") {
            const compHeading = vmShopComp?.heading?.trim() || str(bs, "heading");
            const compIntro = vmShopComp?.intro?.trim() || str(bs, "intro");
            const colFeat = vmShopComp?.colFeature?.trim() || str(bs, "col_feature");
            const colOne = vmShopComp?.colOne?.trim() || str(bs, "col_one");
            const colTwo = vmShopComp?.colTwo?.trim() || str(bs, "col_two");
            const rows = vmShopComp?.rows?.length
              ? vmShopComp.rows.map((r) => [String(r.feature ?? ""), String(r.value1 ?? ""), String(r.value2 ?? "")])
              : str(bs, "rows")
                  .split(/\r?\n/)
                  .map((r) => r.trim().split("|").map((c) => c.trim()))
                  .filter((c) => c[0]);
            return (
              <div key={b.id} className={`${CARD} text-center sm:text-left`}>
                <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
                  <ShopGuideIcon icon={str(bs, "icon")} />
                  <h2 className="text-2xl sm:text-3xl font-black text-zinc-950">{compHeading}</h2>
                </div>
                {compIntro && <p className="text-sm sm:text-base mb-8 leading-relaxed text-zinc-600">{compIntro}</p>}
                <div className="sm:hidden space-y-4 text-left">
                  {rows.map((c, i) => (
                    <div key={i} className="rounded-2xl border border-zinc-200 overflow-hidden">
                      <p className="px-4 py-3 font-bold text-zinc-900 bg-zinc-50 border-b border-zinc-100 text-center">{c[0]}</p>
                      <div className="divide-y divide-zinc-100">
                        <div className="flex flex-col items-center text-center gap-1 px-4 py-3">
                          <span className="text-xs font-bold uppercase tracking-wide text-success">{colOne}</span>
                          <span className="text-sm font-semibold text-zinc-700">{c[1] ?? ""}</span>
                        </div>
                        <div className="flex flex-col items-center text-center gap-1 px-4 py-3">
                          <span className="text-xs font-bold uppercase tracking-wide text-brand">{colTwo}</span>
                          <span className="text-sm text-zinc-500">{c[2] ?? ""}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block relative text-left">
                  <div className="overflow-x-auto rounded-2xl border border-zinc-200">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b bg-zinc-100/50 border-zinc-200">
                          <th className="p-4 font-bold uppercase tracking-wider">{colFeat}</th>
                          <th className="p-4 font-bold uppercase tracking-wider text-success">{colOne}</th>
                          <th className="p-4 font-bold uppercase tracking-wider text-brand">{colTwo}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {rows.map((c, i) => (
                          <tr key={i} className={cycle++ % 2 ? "bg-zinc-50/50" : ""}>
                            <td className="p-4 font-bold">{c[0]}</td>
                            <td className="p-4">{c[1] ?? ""}</td>
                            <td className="p-4">{c[2] ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          }
          if (b.type === "why_us") {
            const whyHeading = vmWhyUs?.heading?.trim() || str(bs, "heading");
            const whyBullets = vmWhyUs?.bullets?.length ? vmWhyUs.bullets : splitLines(str(bs, "bullets"));
            return (
              <div key={b.id} className={CARD}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                  <div className="text-center sm:text-left">
                    <div className="flex flex-col items-center text-center gap-3 mb-6 sm:flex-row sm:items-center sm:text-left">
                      <ShopGuideIcon icon={str(bs, "icon")} />
                      <h2 className="text-2xl sm:text-3xl font-black text-zinc-950">{whyHeading}</h2>
                    </div>
                    <ul className="space-y-4">
                      {whyBullets.map((t, i) => (
                        <li key={i} className="flex items-center justify-center gap-3 sm:items-start sm:justify-start">
                          <svg className="w-6 h-6 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21.801 10A10 10 0 1 1 17 3.335" /><path d="m9 11 3 3L22 4" /></svg>
                          <span className="text-sm sm:text-base text-zinc-700">{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-8 rounded-[2rem] border text-center bg-zinc-50 border-zinc-200">
                    <svg className="w-12 h-12 text-success mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>
                    <h3 className="text-xl font-bold mb-2 text-zinc-950">{str(bs, "side_title")}</h3>
                    <p className="text-xs sm:text-sm text-zinc-600">{str(bs, "side_text")}</p>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })}
        {orderedBlocks(section).length === 0 && (vmSubtitle || flavorFamilies.length > 0) && (
          <div className={CARD}>
            {vmSubtitle && <p className="text-sm sm:text-base text-zinc-600 mb-6">{vmSubtitle}</p>}
            {flavorFamilies.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {flavorFamilies.map((ff) => (
                  <div key={ff.id} className="p-5 rounded-2xl border bg-zinc-50 border-zinc-200">
                    <h4 className="font-bold text-sm mb-2 text-success">{ff.name}</h4>
                    <p className="text-xs leading-relaxed text-zinc-600">{ff.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

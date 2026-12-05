import type { SectionProps } from "../index";
import { assetUrl, str } from "@/lib/theme/settings";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields } from "@/lib/data/site-config";
import { ShopImage } from "@/components/ui/ShopImage";
import { PackagingControl } from "./PackagingControl";
import { splitLines } from "./Juul1Info";

const IMG = "absolute inset-0 w-full h-full object-cover rounded-2xl";

/** `strong first part: rest` spec line (Liquid split: ': '). */
function Spec({ text }: { text: string }) {
  const i = text.indexOf(": ");
  if (i === -1) return <span>{text}</span>;
  return (
    <span>
      <strong>{text.slice(0, i)}:</strong> {text.slice(i + 2)}
    </span>
  );
}

function PackImage({ setting, asset, alt }: { setting: string; asset: string; alt: string }) {
  if (setting) return <ShopImage src={setting} width={1000} className={IMG} sizes="(max-width: 1024px) 100vw, 50vw" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={assetUrl(asset)} alt={alt} className={IMG} loading="lazy" width="1000" height="1000" />;
}

/** sections/juul1-packaging.liquid */
export default async function Juul1Packaging({ section, ctx }: SectionProps) {
  const s = section.settings;
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const vm = colIdNum ? await getCollectionVmMetafields(colIdNum) : {};
  const vmPack = (vm.packaging && typeof vm.packaging === "object" ? vm.packaging : null) as {
    heading?: string;
    subtitle?: string;
    oldToggleLabel?: string;
    oldImage?: string;
    oldBadge?: string;
    oldSpecsHeading?: string;
    oldSpecs?: string[];
    newToggleLabel?: string;
    newImage?: string;
    newBadge?: string;
    newSpecsHeading?: string;
    newSpecs?: string[];
  } | null;
  const oldSpecs = vmPack?.oldSpecs?.length ? vmPack.oldSpecs : splitLines(str(s, "old_specs"));
  const newSpecs = vmPack?.newSpecs?.length ? vmPack.newSpecs : splitLines(str(s, "new_specs"));
  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900" data-juul1-packaging>
      <PackagingControl />
      <div className="max-w-7xl mx-auto px-6">
        <div className="py-6 sm:p-8 md:p-12 sm:rounded-[2.5rem] sm:border sm:bg-white border-zinc-200">
          <div className="j1-pack-grid gap-8 lg:gap-12 items-center">
            <div className="j1-pack-grid__text space-y-6">
              <div className="flex flex-col items-center text-center gap-3 lg:flex-row lg:items-center lg:text-left">
                <div className="p-3 rounded-2xl bg-success/10 text-success shrink-0">
                  <svg className="w-6 h-6 sm:w-8 sm:h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /></svg>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black">{vmPack?.heading?.trim() || str(s, "heading")}</h2>
              </div>
              <p className="text-sm sm:text-base md:text-lg leading-relaxed text-zinc-600 text-center lg:text-left">{vmPack?.subtitle?.trim() || str(s, "subtitle")}</p>
              <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-zinc-100 rounded-2xl w-fit mx-auto lg:justify-start lg:mx-0">
                <button type="button" data-j1-pack="old" className="j1-pack-old is-active px-4 py-2 sm:px-6 sm:py-2.5 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider font-black transition-all cursor-pointer text-zinc-500 hover:text-zinc-800">{vmPack?.oldToggleLabel?.trim() || str(s, "old_toggle_label")}</button>
                <button type="button" data-j1-pack="new" className="j1-pack-new px-4 py-2 sm:px-6 sm:py-2.5 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider font-black transition-all cursor-pointer text-zinc-500 hover:text-zinc-800">{vmPack?.newToggleLabel?.trim() || str(s, "new_toggle_label")}</button>
              </div>
            </div>

            <div className="j1-pack-grid__image flex justify-center">
              <div className="relative w-full max-w-md aspect-square rounded-3xl overflow-visible p-2">
                <div data-j1-glow className="absolute inset-2 rounded-3xl blur-3xl opacity-50 transition-all duration-700"></div>
                <div data-j1-frame className="relative w-full h-full rounded-[2.5rem] overflow-hidden border p-4 shadow-2xl transition-all duration-500 bg-white border-success/50">
                  <div data-j1-img="old" className="relative w-full h-full">
                    <PackImage setting={vmPack?.oldImage?.trim() || str(s, "old_image")} asset="juul_old_packaging.png" alt={str(s, "old_image_alt")} />
                    <div className="absolute bottom-4 left-4 bg-success/80 backdrop-blur-md px-4 py-1.5 rounded-full text-[10px] text-white font-black uppercase tracking-wider">{vmPack?.oldBadge?.trim() || str(s, "old_badge")}</div>
                  </div>
                  <div data-j1-img="new" className="relative w-full h-full" hidden>
                    <PackImage setting={vmPack?.newImage?.trim() || str(s, "new_image")} asset="juul_new_packaging.png" alt={str(s, "new_image_alt")} />
                    <div className="absolute bottom-4 left-4 bg-brand/80 backdrop-blur-md px-4 py-1.5 rounded-full text-[10px] text-white font-black uppercase tracking-wider">{vmPack?.newBadge?.trim() || str(s, "new_badge")}</div>
                  </div>
                </div>
                <button type="button" data-j1-pack-flip aria-label="Previous packaging" className="j1-pack-arrow absolute top-1/2 -translate-y-1/2 left-2 sm:-left-4 z-20 p-3 rounded-full shadow-lg border transition-all cursor-pointer bg-success border-success/40 text-white">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
                </button>
                <button type="button" data-j1-pack-flip aria-label="Next packaging" className="j1-pack-arrow absolute top-1/2 -translate-y-1/2 right-2 sm:-right-4 z-20 p-3 rounded-full shadow-lg border transition-all cursor-pointer bg-success border-success/40 text-white">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                </button>
              </div>
            </div>

            <div className="j1-pack-grid__specs relative overflow-hidden min-h-[260px]">
              <div data-j1-panel="old" className="p-6 rounded-3xl border transition-all duration-300 border-success/20 shadow-[0_10px_30px_color-mix(in_srgb,var(--color-success)_5%,transparent)]">
                <h4 className="text-xl font-bold text-success mb-4 flex flex-col items-center text-center gap-2 lg:flex-row lg:items-center lg:text-left">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                  {vmPack?.oldSpecsHeading?.trim() || str(s, "old_specs_heading")}
                </h4>
                <ul className="space-y-3 text-base leading-relaxed">
                  {oldSpecs.map((spec, i) => (
                    <li key={i} className="flex flex-col items-center text-center gap-1.5 text-zinc-500 lg:flex-row lg:items-start lg:text-left lg:gap-2.5">
                      <span className="text-success shrink-0 text-lg">&bull;</span>
                      <Spec text={spec} />
                    </li>
                  ))}
                </ul>
              </div>
              <div data-j1-panel="new" className="p-6 rounded-3xl border transition-all duration-300 bg-brand/10 border-brand/25 shadow-[0_10px_30px_color-mix(in_srgb,var(--color-brand)_5%,transparent)]" hidden>
                <h4 className="text-xl font-bold text-brand mb-4 flex flex-col items-center text-center gap-2 lg:flex-row lg:items-center lg:text-left">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
                  {vmPack?.newSpecsHeading?.trim() || str(s, "new_specs_heading")}
                </h4>
                <ul className="space-y-3 text-base leading-relaxed">
                  {newSpecs.map((spec, i) => (
                    <li key={i} className="flex flex-col items-center text-center gap-1.5 text-zinc-700 font-medium lg:flex-row lg:items-start lg:text-left lg:gap-2.5">
                      <span className="text-brand shrink-0 text-lg">&bull;</span>
                      <Spec text={spec} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

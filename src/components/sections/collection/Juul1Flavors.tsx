import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields, getFlavorsForStore } from "@/lib/data/site-config";
import { RawSetting } from "@/components/ui/RichText";
import { FlavorsSliderControl } from "./FlavorsSliderControl";

/** sections/juul1-flavors.liquid */
export default async function Juul1Flavors({ section, ctx }: SectionProps) {
  const s = section.settings;
  const blocks = orderedBlocks(section);
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const [storeFlavors, vm] = await Promise.all([
    getFlavorsForStore(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const vmFlavors = (vm.flavors && typeof vm.flavors === "object" ? vm.flavors : null) as {
    heading?: string;
    packNote?: string;
    strengthLabel?: string;
    items?: { name?: string; color?: string; profile?: string; desc?: string; strength?: string; price?: string }[];
  } | null;
  const hasVmFlavors = Boolean(vmFlavors?.items?.length);
  const useStore = !hasVmFlavors && storeFlavors.length > 0;
  const heading = vmFlavors?.heading?.trim() || str(s, "heading");
  const packNote = vmFlavors?.packNote?.trim() || str(s, "pack_note");
  const strengthLabel = vmFlavors?.strengthLabel?.trim() || str(s, "strength_label");
  const cardItems = hasVmFlavors
    ? (vmFlavors?.items ?? []).map((f, idx) => ({
        id: `vm-fl-${idx}`,
        name: String(f.name ?? ""),
        color: String(f.color ?? "#10b981"),
        profile: String(f.profile ?? ""),
        desc: String(f.desc ?? ""),
        strength: String(f.strength ?? ""),
        price: String(f.price ?? ""),
      }))
    : blocks.map((b) => ({
        id: b.id,
        name: str(b.settings, "name"),
        color: str(b.settings, "color"),
        profile: str(b.settings, "profile"),
        desc: str(b.settings, "desc"),
        strength: str(b.settings, "strength"),
        price: str(b.settings, "price"),
      }));
  return (
    <section className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900">
      <div className="max-w-7xl mx-auto px-6">
        <div className="py-6 sm:p-8 md:p-12 sm:rounded-[2.5rem] sm:border bg-zinc-50 border-zinc-200">
          <div className="flex items-start sm:items-center justify-center gap-3 mb-10">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" /></svg>
            <h2 className="text-3xl md:text-5xl font-black text-center tracking-tight">{heading}</h2>
          </div>

          <div className="relative w-full overflow-hidden py-4 group/slider" data-j1-flavors>
            <FlavorsSliderControl />
            <button type="button" data-j1f-prev aria-label="Previous" className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/80 backdrop-blur-md shadow-xl border border-zinc-200 opacity-0 group-hover/slider:opacity-100 transition-opacity cursor-pointer hidden sm:flex">
              <svg className="w-5 h-5 text-zinc-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button type="button" data-j1f-next aria-label="Next" className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/80 backdrop-blur-md shadow-xl border border-zinc-200 opacity-0 group-hover/slider:opacity-100 transition-opacity cursor-pointer hidden sm:flex">
              <svg className="w-5 h-5 text-zinc-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>

            <div data-j1f-track className="flex gap-6 w-full overflow-x-auto snap-x snap-mandatory pb-8 px-2 scrollbar-hide">
              {useStore
                ? storeFlavors.map((fl) => {
                    const color = fl.color || "#10b981";
                    return (
                      <div key={fl.id} className="w-[calc(100vw-64px)] sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] snap-center flex-shrink-0 p-6 rounded-[2rem] border flex flex-col items-center text-center transition-all hover:-translate-y-2 bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-8">{fl.inStock ? "In Stock" : "Out of Stock"}</p>
                        <div className="w-16 h-36 relative mb-10 sm:mb-8 scale-110 sm:scale-100 flex items-center justify-center">
                          {fl.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={fl.image} alt={fl.name} className="max-h-36 object-contain" />
                          ) : (
                            <>
                              <div className="absolute top-0 w-full h-10 bg-zinc-900 rounded-t-xl z-20"></div>
                              <div className="absolute top-10 w-full h-2 z-20" style={{ backgroundColor: color }}></div>
                              <div className="absolute top-12 w-full h-20 rounded-b-sm border-x border-b overflow-hidden bg-zinc-100 border-zinc-300">
                                <div className="absolute bottom-0 w-full h-[85%] bg-zinc-400/20"></div>
                                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-zinc-500/30"></div>
                              </div>
                              <div className="absolute bottom-0 w-full flex justify-between px-2 pt-1">
                                <div className="w-3 h-2 bg-yellow-500 rounded-b-sm"></div>
                                <div className="w-3 h-2 bg-yellow-500 rounded-b-sm"></div>
                              </div>
                            </>
                          )}
                        </div>
                        <h3 className="text-xl font-black mb-1">{fl.name}</h3>
                      </div>
                    );
                  })
                : cardItems.map((b) => (
                <div key={b.id} className="w-[calc(100vw-64px)] sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] snap-center flex-shrink-0 p-6 rounded-[2rem] border flex flex-col items-center text-center transition-all hover:-translate-y-2 bg-white border-zinc-200 shadow-xl shadow-zinc-200/50">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-8">{packNote}</p>
                  <div className="w-16 h-36 relative mb-10 sm:mb-8 scale-110 sm:scale-100">
                    <div className="absolute top-0 w-full h-10 bg-zinc-900 rounded-t-xl z-20"></div>
                    <div className="absolute top-10 w-full h-2 z-20" style={{ backgroundColor: b.color }}></div>
                    <div className="absolute top-12 w-full h-20 rounded-b-sm border-x border-b overflow-hidden bg-zinc-100 border-zinc-300">
                      <div className="absolute bottom-0 w-full h-[85%] bg-zinc-400/20"></div>
                      <div className="absolute bottom-3 left-3 w-1.5 h-1.5 rounded-full bg-white/40"></div>
                      <div className="absolute top-4 right-2 w-1 h-1 rounded-full bg-white/30"></div>
                      <div className="absolute bottom-6 left-5 w-2 h-2 rounded-full bg-white/30"></div>
                      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-zinc-500/30"></div>
                    </div>
                    <div className="absolute bottom-0 w-full flex justify-between px-2 pt-1">
                      <div className="w-3 h-2 bg-yellow-500 rounded-b-sm"></div>
                      <div className="w-3 h-2 bg-yellow-500 rounded-b-sm"></div>
                    </div>
                  </div>
                  <h3 className="text-xl font-black mb-1">{b.name}</h3>
                  <p className="text-sm font-semibold mb-4 text-brand">{b.profile}</p>
                  <p className="text-xs sm:text-[11px] leading-relaxed not-italic sm:italic mb-6 flex-1 text-zinc-500">
                    &quot;<RawSetting html={b.desc} />&quot;
                  </p>
                  <div className="w-full pt-4 border-t border-zinc-200">
                    <p className="text-[10px] font-bold mb-2 uppercase text-zinc-400">{strengthLabel}: {b.strength}</p>
                    <p className="text-2xl font-black">{b.price}</p>
                  </div>
                </div>
              ))
              }
            </div>

            <div className="flex sm:hidden justify-center gap-1.5 mt-2" data-j1f-dots aria-hidden="true">
              {(useStore ? storeFlavors : cardItems).map((b) => (
                <span key={b.id} className="w-1.5 h-1.5 rounded-full transition-colors bg-zinc-300" data-j1f-dot></span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

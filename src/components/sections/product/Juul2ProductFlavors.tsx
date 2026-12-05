import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";
import { getFlavorsForStore } from "@/lib/data/site-config";

/** sections/juul2-product-flavors.liquid (compatible pods grid) */
export default async function Juul2ProductFlavors({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const selectedIds = Array.isArray(product?.metafields["vape.flavors"])
    ? (product!.metafields["vape.flavors"] as unknown[]).map(String)
    : [];
  const allStoreFlavors = selectedIds.length || orderedBlocks(section).length === 0 ? await getFlavorsForStore() : [];
  const matchedFlavors = selectedIds.length
    ? allStoreFlavors.filter((f) => selectedIds.includes(f.id) || selectedIds.includes(f.id.split("/").pop() || ""))
    : allStoreFlavors;
  const blocks = orderedBlocks(section);
  const useStoreFlavors = matchedFlavors.length > 0;
  return (
    <section className="py-20 border-y bg-zinc-100/40 border-zinc-200 relative overflow-hidden text-zinc-900">
      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden" aria-hidden="true">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full blur-[130px] bg-brand/20"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full blur-[100px] bg-brand/15"></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-200 bg-white/50 backdrop-blur-sm">
            <svg className="w-3.5 h-3.5 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" /></svg>
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600">{str(s, "eyebrow")}</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-zinc-950">
            {str(s, "heading_top")} <br />
            <span className="inline-block pr-1 text-transparent bg-clip-text bg-gradient-to-r from-brand to-brand-dark">{str(s, "heading_accent")}</span>
          </h2>
          <p className="text-xs sm:text-sm max-w-2xl mx-auto font-light leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: str(s, "subtitle") }} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {useStoreFlavors
            ? matchedFlavors.map((fl) => {
                const color = fl.color || "#10b981";
                return (
                  <div key={fl.id} className="group flex flex-col justify-between rounded-3xl p-4 sm:p-6 border transition-all duration-300 relative overflow-hidden bg-white border-zinc-200 hover:border-zinc-300 hover:shadow-lg hover:shadow-zinc-200/50">
                    <div className="text-center mb-6">
                      <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400">{fl.inStock ? "In Stock" : "Out of Stock"}</span>
                      <div className="h-[1px] w-8 mx-auto mt-2 bg-gradient-to-r from-zinc-200 to-zinc-300"></div>
                    </div>
                    <div className="h-44 flex items-center justify-center relative mb-6">
                      {fl.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fl.image} alt={fl.name} className="max-h-40 object-contain group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="relative w-16 h-36 flex flex-col items-center group-hover:scale-105 transition-transform duration-500">
                          <div className="w-12 h-10 bg-zinc-900 rounded-t-lg relative flex items-center justify-center shadow-md">
                            <div className="w-4 h-1 rounded-full bg-black"></div>
                            <div className="absolute bottom-0 left-0 right-0 h-1.5 shadow-inner" style={{ backgroundColor: color }}></div>
                          </div>
                          <div className="w-11 h-20 bg-zinc-900/40 border-x border-b border-white/10 relative flex flex-col justify-end overflow-hidden">
                            <div className="w-full h-[80%] rounded-b-sm transition-all duration-500 relative" style={{ backgroundColor: `${color}2e`, boxShadow: `inset 0 -15px 30px ${color}10` }}></div>
                          </div>
                          <div className="w-9 h-2 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 rounded-b-sm"></div>
                        </div>
                      )}
                    </div>
                    <div className="text-center space-y-1.5 flex-grow flex flex-col justify-end">
                      <h3 className="text-base font-black text-zinc-950">{fl.name}</h3>
                    </div>
                  </div>
                );
              })
            : blocks.map((b) => {
            const color = str(b.settings, "color");
            return (
              <div key={b.id} className="group flex flex-col justify-between rounded-3xl p-4 sm:p-6 border transition-all duration-300 relative overflow-hidden bg-white border-zinc-200 hover:border-zinc-300 hover:shadow-lg hover:shadow-zinc-200/50">
                <div className="text-center mb-6">
                  <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400">{str(b.settings, "pack")}</span>
                  <div className="h-[1px] w-8 mx-auto mt-2 bg-gradient-to-r from-zinc-200 to-zinc-300"></div>
                </div>
                <div className="h-44 flex items-center justify-center relative mb-6">
                  <div className="relative w-16 h-36 flex flex-col items-center group-hover:scale-105 transition-transform duration-500">
                    <div className="w-12 h-10 bg-zinc-900 rounded-t-lg relative flex items-center justify-center shadow-md">
                      <div className="w-4 h-1 rounded-full bg-black"></div>
                      <div className="absolute bottom-0 left-0 right-0 h-1.5 shadow-inner" style={{ backgroundColor: color }}></div>
                    </div>
                    <div className="w-11 h-20 bg-zinc-900/40 border-x border-b border-white/10 relative flex flex-col justify-end overflow-hidden">
                      <div className="w-full h-[80%] rounded-b-sm transition-all duration-500 relative" style={{ backgroundColor: `${color}2e`, boxShadow: `inset 0 -15px 30px ${color}10` }}>
                        <div className="absolute bottom-2 left-2 w-1 h-1 rounded-full bg-white/20"></div>
                        <div className="absolute top-4 right-3 w-1.5 h-1.5 rounded-full bg-white/10 animate-pulse"></div>
                      </div>
                      <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-2 bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-500 opacity-60"></div>
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-4 h-3 bg-zinc-600 rounded-sm flex flex-col justify-center items-center opacity-70">
                        <div className="w-2.5 h-[1px] bg-zinc-400"></div>
                        <div className="w-2 h-[1px] bg-zinc-400 mt-0.5"></div>
                      </div>
                    </div>
                    <div className="w-9 h-2 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 rounded-b-sm flex justify-around px-2 py-0.5 shadow-sm">
                      <div className="w-1.5 h-full bg-zinc-900/60 rounded-full"></div>
                      <div className="w-1.5 h-full bg-zinc-900/60 rounded-full"></div>
                    </div>
                  </div>
                </div>
                <div className="text-center space-y-1.5 flex-grow flex flex-col justify-end">
                  <h3 className="text-base font-black text-zinc-950">{str(b.settings, "name")}</h3>
                  <p className="inline-block pr-1 text-xs font-semibold text-transparent bg-clip-text bg-gradient-to-r from-brand to-brand-dark">{str(b.settings, "note")}</p>
                  <p className="text-[11px] font-medium italic leading-relaxed py-1.5 px-2 line-clamp-3 text-zinc-600">&quot;<span dangerouslySetInnerHTML={{ __html: str(b.settings, "description") }} />&quot;</p>
                  <p className="text-[10px] font-bold text-zinc-500">Strength: {str(b.settings, "strength")}</p>
                  <p className="text-sm font-black pt-1 text-zinc-900">{str(b.settings, "price")}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";

/** sections/trust-bar.liquid */
export default async function TrustBar({ section }: SectionProps) {
  const s = section.settings;
  const site = await getSiteSettings().catch(() => null);
  const feat = site?.home?.features ?? [];
  const t = (i: number) => ({
    title: feat[i]?.title?.trim() || str(s, `item_${i + 1}_title`),
    subtitle: feat[i]?.desc?.trim() || str(s, `item_${i + 1}_subtitle`),
  });
  const i1 = t(0);
  const i2 = t(1);
  const i3 = t(2);
  const i4 = t(3);
  return (
    <section className="vp-trust border-b transition-colors duration-500 overflow-hidden bg-zinc-50 border-zinc-200/60">
      <div className="vp-trust__in max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 lg:divide-x divide-zinc-200/50">
    
          <div className="group flex items-center gap-4 text-left justify-start lg:px-6 pt-0 cursor-pointer">
            <div className="p-3 rounded-2xl border transition-all duration-300 group-hover:shadow-lg bg-white border-zinc-200 group-hover:border-zinc-300 group-hover:shadow-zinc-200/50">
              <div className="flex items-center justify-center w-6 h-6 relative group-hover:scale-110 transition-transform duration-300">
                <div className="absolute flex flex-col items-center justify-end w-[200px] h-[100px]" style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%) scale(0.2)", transformOrigin: "center" }}>
                  <div className="trustbar-truck-bounce w-[130px] mb-[6px]">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 198 93">
                      <path strokeWidth="3" stroke="#282828" fill="#F83D3D" d="M135 22.5H177.264C178.295 22.5 179.22 23.133 179.594 24.0939L192.33 56.8443C192.442 57.1332 192.5 57.4404 192.5 57.7504V89C192.5 90.3807 191.381 91.5 190 91.5H135C133.619 91.5 132.5 90.3807 132.5 89V25C132.5 23.6193 133.619 22.5 135 22.5Z" />
                      <path strokeWidth="3" stroke="#282828" fill="#7D7C7C" d="M146 33.5H181.741C182.779 33.5 183.709 34.1415 184.078 35.112L190.538 52.112C191.16 53.748 189.951 55.5 188.201 55.5H146C144.619 55.5 143.5 54.3807 143.5 53V36C143.5 34.6193 144.619 33.5 146 33.5Z" />
                      <path strokeWidth="2" stroke="#282828" fill="#282828" d="M150 65C150 65.39 149.763 65.8656 149.127 66.2893C148.499 66.7083 147.573 67 146.5 67C145.427 67 144.501 66.7083 143.873 66.2893C143.237 65.8656 143 65.39 143 65C143 64.61 143.237 64.1344 143.873 63.7107C144.501 63.2917 145.427 63 146.5 63C147.573 63 148.499 63.2917 149.127 63.7107C149.763 64.1344 150 64.61 150 65Z" />
                      <rect strokeWidth="2" stroke="#282828" fill="#FFFCAB" rx="1" height="7" width="5" y="63" x="187" />
                      <rect strokeWidth="2" stroke="#282828" fill="#282828" rx="1" height="11" width="4" y="81" x="193" />
                      <rect strokeWidth="3" stroke="#282828" fill="#DFDFDF" rx="2.5" height="90" width="121" y="1.5" x="6.5" />
                      <rect strokeWidth="2" stroke="#282828" fill="#DFDFDF" rx="2" height="4" width="6" y="84" x="1" />
                    </svg>
                  </div>
                  <div className="w-[130px] flex items-center justify-between px-[10px] pl-[15px] absolute bottom-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 30 30" className="w-[24px]">
                      <circle strokeWidth="3" stroke="#282828" fill="#282828" r="13.5" cy="15" cx="15" />
                      <circle fill="#DFDFDF" r="7" cy="15" cx="15" />
                    </svg>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 30 30" className="w-[24px]">
                      <circle strokeWidth="3" stroke="#282828" fill="#282828" r="13.5" cy="15" cx="15" />
                      <circle fill="#DFDFDF" r="7" cy="15" cx="15" />
                    </svg>
                  </div>
                  <div className="w-[110%] h-[2.5px] relative bottom-0 self-end rounded-[3px] overflow-hidden" style={{ backgroundColor: "#282828" }}>
                    <div className="trustbar-road absolute w-[20px] h-full rounded-[3px] border-l-[10px] border-l-[#F83D3D]" style={{ backgroundColor: "#282828", right: "-50%" }}></div>
                    <div className="trustbar-road absolute w-[10px] h-full rounded-[3px] border-l-[4px] border-l-[#F83D3D]" style={{ backgroundColor: "#282828", right: "-65%" }}></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs sm:text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-zinc-700">
                {i1.title}
              </h4>
              <p className="text-[10px] sm:text-xs font-light text-zinc-500">
                {i1.subtitle}
              </p>
            </div>
          </div>
    
          <div className="group flex items-center gap-4 text-left justify-start lg:px-6 pt-0 lg:pt-0 cursor-pointer">
            <div className="p-3 rounded-2xl border transition-all duration-300 group-hover:shadow-lg bg-white border-zinc-200 group-hover:border-zinc-300 group-hover:shadow-zinc-200/50">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 text-zinc-800">
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs sm:text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-zinc-700">
                {i2.title}
              </h4>
              <p className="text-[10px] sm:text-xs font-light text-zinc-500">
                {i2.subtitle}
              </p>
            </div>
          </div>
    
          <div className="group flex items-center gap-4 text-left justify-start lg:px-6 pt-4 border-t border-zinc-200/50 lg:pt-0 lg:border-t-0 cursor-pointer">
            <div className="p-3 rounded-2xl border transition-all duration-300 group-hover:shadow-lg bg-white border-zinc-200 group-hover:border-zinc-300 group-hover:shadow-zinc-200/50">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 text-zinc-800">
                <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
              </svg>
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs sm:text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-zinc-700">
                {i3.title}
              </h4>
              <p className="text-[10px] sm:text-xs font-light text-zinc-500">
                {i3.subtitle}
              </p>
            </div>
          </div>
    
          <div className="group flex items-center gap-4 text-left justify-start lg:px-6 pt-4 border-t border-zinc-200/50 lg:pt-0 lg:border-t-0 cursor-pointer">
            <div className="p-3 rounded-2xl border transition-all duration-300 group-hover:shadow-lg bg-white border-zinc-200 group-hover:border-zinc-300 group-hover:shadow-zinc-200/50">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 text-zinc-800">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <polyline points="16 11 18 13 22 9" />
              </svg>
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs sm:text-sm font-black tracking-tight transition-colors duration-300 text-zinc-950 group-hover:text-zinc-700">
                {i4.title}
              </h4>
              <p className="text-[10px] sm:text-xs font-light text-zinc-500">
                {i4.subtitle}
              </p>
            </div>
          </div>
    
        </div>
      </div>
    </section>
    
    
    
    
    
  );
}

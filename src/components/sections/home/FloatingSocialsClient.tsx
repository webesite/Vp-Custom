"use client";

import { useState } from "react";

type Item = { kind: "whatsapp" | "messenger" | "phone"; href: string; label: string };

const BG = { whatsapp: "bg-[#25D366]", messenger: "bg-[#0084FF]", phone: "bg-brand" } as const;
const TIP = "absolute right-[70px] px-3 py-1.5 text-xs font-bold rounded-lg shadow-md whitespace-nowrap bg-white text-zinc-900 border border-zinc-200 opacity-0 translate-x-2 transition-all duration-200 max-sm:opacity-100 max-sm:translate-x-0 group-hover:opacity-100 group-hover:translate-x-0 pointer-events-none";

function Icon({ kind }: { kind: Item["kind"] }) {
  if (kind === "whatsapp")
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347" /><path d="M20.52 3.449C12.831-3.984.106 1.407.101 11.893c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c10.337 0 16.93-9.882 12.337-18.297M12 21.785h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.002-5.45 4.437-9.884 9.889-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884" /></svg>
    );
  if (kind === "messenger")
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7"><path d="M12 2C6.477 2 2 6.145 2 11.259c0 2.896 1.487 5.485 3.793 7.151v4.116l3.46-1.905c.875.241 1.796.37 2.747.37 5.523 0 10-4.145 10-9.259S17.523 2 12 2zm1.093 12.545l-2.77-2.96-5.413 2.96 5.945-6.31 2.846 2.96 5.336-2.96-5.944 6.31z" /></svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.18z" /></svg>
  );
}

export function FloatingSocialsClient({ uid, label, items }: { uid: string; label: string; items: Item[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div id={uid} data-floating-socials className="fixed right-6 bottom-20 lg:bottom-6 z-[45] flex flex-col items-center">
      <div data-fs-menu className={`${open ? "flex" : "hidden"} flex-col gap-4 mb-4 items-center`}>
        {items.map((it) => (
          <a key={it.kind} href={it.href} {...(it.kind === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className="relative flex items-center justify-end group">
            <span className={TIP}>{it.label}</span>
            <span className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-[0_8px_20px_rgba(0,0,0,0.15)] transition-transform hover:scale-110 ${BG[it.kind]}`}>
              <Icon kind={it.kind} />
            </span>
          </a>
        ))}
      </div>
      <button type="button" data-fs-toggle aria-label="Toggle live chat" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="group flex flex-col items-center justify-center outline-none focus:outline-none">
        <span data-fs-fab className={`relative w-[60px] h-[60px] rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 overflow-hidden border-2 border-brand ${open ? "bg-brand text-white scale-95" : "bg-zinc-950 text-brand"}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-7 h-7${open ? " hidden" : ""}`}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`w-7 h-7${open ? "" : " hidden"}`}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </span>
        <span className="h-5 mt-1 flex items-center justify-center">
          <span data-fs-label className={`text-[11px] font-bold tracking-wide whitespace-nowrap text-zinc-600${open ? " hidden" : ""}`}>{label}</span>
        </span>
      </button>
    </div>
  );
}

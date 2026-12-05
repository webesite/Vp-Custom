const P = { className: "w-6 h-6 sm:w-7 sm:h-7", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

function SpecIcon({ icon }: { icon: string }) {
  switch (icon.trim().toLowerCase()) {
    case "battery": return <svg {...P}><rect width="16" height="10" x="2" y="7" rx="2" ry="2" /><line x1="22" x2="22" y1="11" y2="13" /></svg>;
    case "zap": return <svg {...P}><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>;
    case "droplet": return <svg {...P}><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" /></svg>;
    case "bluetooth": return <svg {...P}><path d="m7 7 10 10-5 5V2l5 5L7 17" /></svg>;
    case "activity": return <svg {...P}><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" /></svg>;
    case "shield": return <svg {...P}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>;
    default: return <svg {...P}><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /><path d="M12 22V12" /><path d="m3.3 7 8.7 5 8.7-5" /></svg>;
  }
}

/** snippets/juul1-spec-card.liquid */
export function SpecCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="group flex items-center gap-5 p-5 sm:p-6 rounded-3xl border transition-all duration-500 cursor-default bg-white/80 backdrop-blur-xl border-zinc-200/80 hover:border-brand/30 hover:shadow-xl hover:shadow-brand/10 hover:-translate-y-1">
      <div className="p-3.5 sm:p-4 rounded-2xl flex-shrink-0 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 bg-gradient-to-br from-brand/10 to-brand/10 text-brand shadow-inner">
        <SpecIcon icon={icon} />
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="text-[10px] sm:text-xs font-black uppercase tracking-widest mb-1 sm:truncate text-zinc-500 group-hover:text-brand transition-colors">{label}</h4>
        <p className="text-sm sm:text-base font-bold sm:truncate text-zinc-900">{value}</p>
      </div>
    </div>
  );
}

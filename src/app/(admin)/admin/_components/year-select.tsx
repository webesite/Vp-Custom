"use client";

import { usePathname, useRouter } from "next/navigation";
import { Download } from "lucide-react";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Year dropdown that reloads the page with ?year=. */
export function YearSelect({ year, years }: { year: number; years: number[] }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <select
      value={year}
      onChange={(e) => router.push(`${pathname}?year=${e.target.value}`)}
      aria-label="Year"
      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
    >
      {years.map((y) => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>
  );
}

/**
 * Financial Overview period: Yearly / Monthly switch, year (and month) pickers and the
 * report download. State lives in the URL (?year=&month=) so the page reloads with it.
 */
export function PeriodPicker({ year, month, years }: { year: number; month: number | null; years: number[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (y: number, m: number | null) => router.push(`${pathname}?year=${y}${m ? `&month=${m}` : ""}`, { scroll: false });
  const nowMonth = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Dubai" })).getMonth() + 1;
  const sel = "rounded-lg border-0 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 outline-none ring-1 ring-white/30 focus:ring-2 focus:ring-amber-300";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg bg-white/15 p-0.5 ring-1 ring-white/25" role="group" aria-label="Report period">
        <button onClick={() => go(year, null)} className={`rounded-md px-3 py-1 text-sm font-semibold ${!month ? "bg-white text-emerald-900" : "text-white hover:bg-white/10"}`}>
          Yearly
        </button>
        <button onClick={() => go(year, month || nowMonth)} className={`rounded-md px-3 py-1 text-sm font-semibold ${month ? "bg-white text-emerald-900" : "text-white hover:bg-white/10"}`}>
          Monthly
        </button>
      </div>
      {month && (
        <select value={month} onChange={(e) => go(year, Number(e.target.value))} aria-label="Month" className={sel}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
      )}
      <select value={year} onChange={(e) => go(Number(e.target.value), month)} aria-label="Year" className={sel}>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download, not a page */}
      <a
        href={`/admin/reports/export?year=${year}${month ? `&month=${month}` : ""}`}
        download
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-bold text-emerald-950 hover:bg-amber-300"
        title="Download the report (opens in Excel / Google Sheets)"
      >
        <Download size={15} /> Report
      </a>
    </div>
  );
}

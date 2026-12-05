"use client";

/* Dependency-free SVG charts for the admin dashboard, with hover details:
   the value, and how much it went up or down compared with the month before. */

import { useState } from "react";

function niceMax(v: number, whole = false): number {
  if (v <= 0) return 4;
  if (whole && v <= 20) return Math.ceil(v / 4) * 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const s of steps) if (s * p >= v) return s * p;
  return 10 * p;
}

function fmt(v: number): string {
  if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(v * 100) / 100);
}

const full = (v: number, whole: boolean) =>
  v.toLocaleString("en-US", { maximumFractionDigits: whole ? 0 : 2, minimumFractionDigits: whole ? 0 : v % 1 ? 2 : 0 });

/** "▲ +3 (+50%) vs Oct" — green up, red down, grey same. */
function Change({ now, before, prevLabel, prefix = "", whole = false }: { now: number; before: number | null; prevLabel: string; prefix?: string; whole?: boolean }) {
  if (before === null) return <p className="mt-1 text-[11px] text-slate-400">First month shown</p>;
  const diff = now - before;
  if (Math.abs(diff) < 0.005) return <p className="mt-1 text-[11px] font-medium text-slate-400">= Same as {prevLabel}</p>;
  const up = diff > 0;
  const pct = before > 0 ? `${up ? "+" : ""}${Math.round((diff / before) * 100)}%` : "new";
  return (
    <p className={`mt-1 text-[11px] font-semibold ${up ? "text-emerald-600" : "text-rose-600"}`}>
      {up ? "▲" : "▼"} {up ? "+" : "−"}
      {prefix}
      {full(Math.abs(diff), whole)} ({pct}) vs {prevLabel}
    </p>
  );
}

function Tip({ x, y, W, H, children }: { x: number; y: number; W: number; H: number; children: React.ReactNode }) {
  const left = (x / W) * 100;
  const shift = left < 18 ? "0%" : left > 82 ? "-100%" : "-50%";
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[150px] rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-left shadow-lg backdrop-blur"
      style={{ left: `${left}%`, top: `${(y / H) * 100}%`, transform: `translate(${shift}, calc(-100% - 12px))` }}
    >
      {children}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
      {items.map((i) => (
        <span key={i.name} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} /> {i.name}
        </span>
      ))}
    </div>
  );
}

/** Stacked monthly bars. Hover: each part, the total, and the change against the month before. */
export function StackedBars({
  data,
  series,
  height = 250,
}: {
  data: { label: string; values: number[]; href?: string }[];
  series: { name: string; color: string }[];
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 500;
  const H = height;
  const padL = 34, padB = 26, padT = 10;
  const totals = data.map((d) => d.values.reduce((s, v) => s + v, 0));
  const max = niceMax(Math.max(0, ...totals), true);
  const plotH = H - padB - padT;
  const slot = (W - padL) / data.length;
  const bw = Math.min(34, slot * 0.56);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const h = hover !== null ? data[hover] : null;
  return (
    <div>
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Monthly orders chart">
          {ticks.map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line x1={padL} x2={W} y1={y} y2={y} stroke="#eef0f5" />
                <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#9aa1ae">{fmt(max * t)}</text>
              </g>
            );
          })}
          {data.map((d, i) => {
            const x = padL + slot * i + (slot - bw) / 2;
            let y = padT + plotH;
            const on = hover === i;
            const bar = (
              <g key={d.label} className={d.href ? "cursor-pointer" : undefined} onMouseEnter={() => setHover(i)}>
                <rect x={padL + slot * i} y={padT} width={slot} height={plotH} fill={on ? "rgba(6,78,59,.06)" : "transparent"} rx={6} />
                {d.values.map((v, k) => {
                  if (v <= 0) return null;
                  const hh = (v / max) * plotH;
                  y -= hh;
                  return (
                    <g key={k}>
                      <rect x={x} y={y} width={bw} height={hh} fill={series[k].color} rx={k === d.values.length - 1 ? 3 : 0} opacity={hover === null || on ? 1 : 0.55} />
                      {hh > 14 && (
                        <text x={x + bw / 2} y={y + hh / 2 + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{v}</text>
                      )}
                    </g>
                  );
                })}
                <text x={padL + slot * i + slot / 2} y={H - 8} textAnchor="middle" fontSize="10.5" fontWeight={on ? 700 : 400} fill={d.href ? "#075c3e" : "#8a91a0"}>{d.label}</text>
              </g>
            );
            return d.href ? <a key={d.label} href={d.href}>{bar}</a> : bar;
          })}
        </svg>
        {h && hover !== null && (
          <Tip x={padL + slot * hover + slot / 2} y={padT + plotH * (1 - totals[hover] / max)} W={W} H={H}>
            <p className="text-xs font-bold text-slate-800">{h.label}</p>
            {series.map((s, k) => (
              <p key={s.name} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.name}
                <b className="ml-auto pl-3 text-slate-800">{h.values[k] || 0}</b>
              </p>
            ))}
            <p className="mt-0.5 flex border-t border-slate-100 pt-0.5 text-[11px] text-slate-600">
              Total <b className="ml-auto text-slate-900">{totals[hover]}</b>
            </p>
            <Change now={totals[hover]} before={hover > 0 ? totals[hover - 1] : null} prevLabel={hover > 0 ? data[hover - 1].label : ""} whole />
            {h.href && <p className="mt-1 text-[10px] text-violet-600">Click to see these orders</p>}
          </Tip>
        )}
      </div>
      <div className="mt-2"><Legend items={series} /></div>
    </div>
  );
}

/** Smooth area line chart. Hover: value + change against the point before. */
export function AreaLine({
  points,
  color = "#0b6e4a",
  height = 240,
  prefix = "",
  whole = false,
  unit = "",
}: {
  points: { label: string; value: number; href?: string }[];
  color?: string;
  height?: number;
  prefix?: string;
  /** Values are counts: keep the axis in whole numbers. */
  whole?: boolean;
  /** Word after the value in the tooltip, e.g. "new customers". */
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 520;
  const H = height;
  const padL = 44, padR = 26, padB = 26, padT = 12;
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)), whole);
  const plotH = H - padB - padT;
  const step = (W - padL - padR) / Math.max(1, points.length - 1);
  const xy = points.map((p, i) => [padL + step * i, padT + plotH * (1 - p.value / max)] as const);
  let d = "";
  xy.forEach(([x, y], i) => {
    if (i === 0) d = `M${x},${y}`;
    else {
      const [px, py] = xy[i - 1];
      const cx = (px + x) / 2;
      d += ` C${cx},${py} ${cx},${y} ${x},${y}`;
    }
  });
  const area = xy.length ? `${d} L${xy[xy.length - 1][0]},${padT + plotH} L${xy[0][0]},${padT + plotH} Z` : "";
  const gid = `g${color.replace(/[^a-z0-9]/gi, "")}`;
  const p = hover !== null ? points[hover] : null;
  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Line chart">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#eef0f5" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#9aa1ae">{fmt(max * t)}</text>
            </g>
          );
        })}
        <path d={area} fill={`url(#${gid})`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        {hover !== null && <line x1={xy[hover][0]} x2={xy[hover][0]} y1={padT} y2={padT + plotH} stroke={color} strokeOpacity=".35" strokeDasharray="4 4" />}
        {xy.map(([x, y], i) => {
          const on = hover === i;
          const dot = (
            <g key={i} className={points[i].href ? "cursor-pointer" : undefined} onMouseEnter={() => setHover(i)}>
              <rect x={x - step / 2} y={padT} width={step} height={plotH + padB} fill="transparent" />
              <circle cx={x} cy={y} r={on ? 6 : 3.5} fill={on ? color : "#fff"} stroke={on ? "#fff" : color} strokeWidth="2" />
              <text x={x} y={H - 8} textAnchor="middle" fontSize="10.5" fontWeight={on ? 700 : 400} fill={points[i].href ? "#075c3e" : "#8a91a0"}>{points[i].label}</text>
            </g>
          );
          return points[i].href ? <a key={i} href={points[i].href}>{dot}</a> : dot;
        })}
      </svg>
      {p && hover !== null && (
        <Tip x={xy[hover][0]} y={xy[hover][1]} W={W} H={H}>
          <p className="text-xs font-bold text-slate-800">{p.label}</p>
          <p className="text-sm font-bold" style={{ color }}>
            {prefix}
            {full(p.value, whole)}
            {unit && <span className="ml-1 text-[11px] font-medium text-slate-500">{unit}</span>}
          </p>
          <Change now={p.value} before={hover > 0 ? points[hover - 1].value : null} prevLabel={hover > 0 ? points[hover - 1].label : ""} prefix={prefix} whole={whole} />
          {p.href && <p className="mt-1 text-[10px] text-violet-600">Click to see the orders</p>}
        </Tip>
      )}
    </div>
  );
}

/** Donut (SVG ring). Hover a slice or a legend row: name, count and share in the middle. */
export function Donut({ parts, label = "Total" }: { parts: { name: string; value: number; color: string; href?: string }[]; label?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const R = 70, r = 46, C = 90;
  let acc = 0;
  const arcs = parts.map((p, i) => {
    const a0 = total ? (acc / total) * Math.PI * 2 : 0;
    acc += p.value;
    const a1 = total ? (acc / total) * Math.PI * 2 : 0;
    return { i, p, a0, a1 };
  });
  const pt = (rad: number, a: number) => [C + rad * Math.sin(a), C - rad * Math.cos(a)];
  const path = (a0: number, a1: number, grow: number) => {
    const sweep = a1 - a0;
    if (sweep >= Math.PI * 2 - 1e-6) {
      // full circle: two half arcs
      const ro = R + grow;
      return `M${C},${C - ro} A${ro},${ro} 0 1 1 ${C - 0.01},${C - ro} M${C},${C - r} A${r},${r} 0 1 0 ${C + 0.01},${C - r} Z`;
    }
    const large = sweep > Math.PI ? 1 : 0;
    const ro = R + grow;
    const [x0, y0] = pt(ro, a0), [x1, y1] = pt(ro, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
    return `M${x0},${y0} A${ro},${ro} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z`;
  };
  const hp = hover !== null ? parts[hover] : null;
  return (
    <div className="flex flex-col items-center gap-5" onMouseLeave={() => setHover(null)}>
      <svg viewBox="0 0 180 180" className="h-48 w-48 shrink-0" role="img" aria-label="Orders by status">
        {total === 0 ? (
          <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke="#eef0f5" strokeWidth={R - r} />
        ) : (
          arcs
            .filter((a) => a.p.value > 0)
            .map((a) => {
              const el = (
                <path
                  key={a.i}
                  d={path(a.a0, a.a1, hover === a.i ? 5 : 0)}
                  fill={a.p.color}
                  fillRule="evenodd"
                  opacity={hover === null || hover === a.i ? 1 : 0.45}
                  onMouseEnter={() => setHover(a.i)}
                  className={a.p.href ? "cursor-pointer transition-opacity" : "transition-opacity"}
                />
              );
              return a.p.href ? <a key={a.i} href={a.p.href}>{el}</a> : el;
            })
        )}
        <text x={C} y={C - 8} textAnchor="middle" fontSize="11" fill="#9aa1ae">{hp ? hp.name : label}</text>
        <text x={C} y={C + 16} textAnchor="middle" fontSize="24" fontWeight="800" fill="#1e2433">{hp ? hp.value : total}</text>
        {hp && total > 0 && <text x={C} y={C + 32} textAnchor="middle" fontSize="11" fontWeight="600" fill={hp.color}>{Math.round((hp.value / total) * 100)}% of all</text>}
      </svg>
      <ul className="grid w-full max-w-xs list-none grid-cols-1 gap-y-1 text-sm">
        {parts.map((p, i) => (
          <li key={p.name} onMouseEnter={() => setHover(i)}>
            <a href={p.href} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 ${hover === i ? "bg-violet-50" : ""} ${p.href ? "hover:bg-slate-50" : "pointer-events-none"}`}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
              <span className="text-slate-600">{p.name}</span>
              <span className="ml-auto pl-3 font-semibold text-slate-800">{p.value}</span>
              {total > 0 && <span className="w-10 text-right text-xs text-slate-400">{Math.round((p.value / total) * 100)}%</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Simple one-colour monthly bars (compact). Hover: value + change against the month before. */
export function Bars({
  points,
  color = "#10b981",
  height = 200,
  unit = "",
}: {
  points: { label: string; value: number; href?: string }[];
  color?: string;
  height?: number;
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 900; // wide and short: a compact strip, not a big square chart
  const H = height;
  const padL = 30, padB = 24, padT = 10;
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)), true);
  const plotH = H - padB - padT;
  const slot = (W - padL) / Math.max(1, points.length);
  const bw = Math.min(38, slot * 0.5);
  const p = hover !== null ? points[hover] : null;
  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Bar chart">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={W} y1={y} y2={y} stroke="#e8ece9" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#9aa1ae">{fmt(max * t)}</text>
            </g>
          );
        })}
        {points.map((pt, i) => {
          const h = (pt.value / max) * plotH;
          const x = padL + slot * i + (slot - bw) / 2;
          const on = hover === i;
          const g = (
            <g key={i} onMouseEnter={() => setHover(i)} className={pt.href ? "cursor-pointer" : undefined}>
              <rect x={padL + slot * i} y={padT} width={slot} height={plotH + padB} fill={on ? "rgba(6,78,59,.05)" : "transparent"} rx={6} />
              {pt.value > 0 && <rect x={x} y={padT + plotH - h} width={bw} height={h} rx={4} fill={color} opacity={hover === null || on ? 1 : 0.55} />}
              <text x={padL + slot * i + slot / 2} y={H - 7} textAnchor="middle" fontSize="10.5" fontWeight={on ? 700 : 400} fill="#6b7280">{pt.label}</text>
            </g>
          );
          return pt.href ? <a key={i} href={pt.href}>{g}</a> : g;
        })}
      </svg>
      {p && hover !== null && (
        <Tip x={padL + slot * hover + slot / 2} y={padT + plotH * (1 - p.value / max)} W={W} H={H}>
          <p className="text-xs font-bold text-slate-800">{p.label}</p>
          <p className="text-sm font-bold" style={{ color }}>
            {full(p.value, true)}
            {unit && <span className="ml-1 text-[11px] font-medium text-slate-500">{unit}</span>}
          </p>
          <Change now={p.value} before={hover > 0 ? points[hover - 1].value : null} prevLabel={hover > 0 ? points[hover - 1].label : ""} whole />
        </Tip>
      )}
    </div>
  );
}

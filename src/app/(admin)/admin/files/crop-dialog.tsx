"use client";

import { useEffect, useRef, useState } from "react";
import { Crop, Loader2, RotateCcw, X } from "lucide-react";

/* Crop an image in the browser: pick a shape (free, square, 4:3, 16:9, 3:4, 4:5), drag the box
   or its corners, then save as a new image or replace the original everywhere. */

const RATIOS: { label: string; r: number | null }[] = [
  { label: "Free", r: null },
  { label: "1:1 Square", r: 1 },
  { label: "4:3", r: 4 / 3 },
  { label: "16:9 Banner", r: 16 / 9 },
  { label: "3:4", r: 3 / 4 },
  { label: "4:5", r: 4 / 5 },
];

type Box = { x: number; y: number; w: number; h: number }; // in image pixels

export function CropDialog({
  url,
  onClose,
  onDone,
}: {
  url: string;
  onClose: () => void;
  /** Gets the cropped file and whether to replace the original. */
  onDone: (file: File, replace: boolean) => Promise<void>;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [ratio, setRatio] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [busy, setBusy] = useState<"" | "new" | "replace">("");
  const [err, setErr] = useState("");
  const drag = useRef<{ mode: "move" | "nw" | "ne" | "sw" | "se"; sx: number; sy: number; b: Box } | null>(null);

  function fit(r: number | null, n = nat) {
    if (!n) return;
    let w = n.w;
    let h = n.h;
    if (r) {
      if (w / h > r) w = Math.round(h * r);
      else h = Math.round(w / r);
    } else {
      w = Math.round(n.w * 0.9);
      h = Math.round(n.h * 0.9);
    }
    setBox({ x: Math.round((n.w - w) / 2), y: Math.round((n.h - h) / 2), w, h });
  }

  useEffect(() => {
    const measure = () => {
      const el = imgRef.current;
      if (el && nat) setScale(el.clientWidth / nat.w);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [nat]);

  function onDown(e: React.PointerEvent, mode: "move" | "nw" | "ne" | "sw" | "se") {
    if (!box) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, b: { ...box } };
  }
  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !nat) return;
    const dx = (e.clientX - d.sx) / scale;
    const dy = (e.clientY - d.sy) / scale;
    let { x, y, w, h } = d.b;
    const min = 20;
    if (d.mode === "move") {
      x = Math.min(Math.max(0, x + dx), nat.w - w);
      y = Math.min(Math.max(0, y + dy), nat.h - h);
    } else {
      const left = d.mode === "nw" || d.mode === "sw";
      const top = d.mode === "nw" || d.mode === "ne";
      let nw = Math.max(min, left ? w - dx : w + dx);
      let nh = Math.max(min, top ? h - dy : h + dy);
      if (ratio) {
        if (Math.abs(dx) > Math.abs(dy)) nh = nw / ratio;
        else nw = nh * ratio;
      }
      const maxW = left ? x + w : nat.w - x;
      const maxH = top ? y + h : nat.h - y;
      if (nw > maxW) {
        nw = maxW;
        if (ratio) nh = nw / ratio;
      }
      if (nh > maxH) {
        nh = maxH;
        if (ratio) nw = nh * ratio;
      }
      if (left) x = x + w - nw;
      if (top) y = y + h - nh;
      w = nw;
      h = nh;
    }
    setBox({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  }
  function onUp() {
    drag.current = null;
  }

  async function save(replace: boolean) {
    if (!box || !imgRef.current) return;
    setErr("");
    setBusy(replace ? "replace" : "new");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = box.w;
      canvas.height = box.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("This browser cannot crop.");
      ctx.drawImage(imgRef.current, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("Could not make the cropped image.");
      const base = (url.split("/").pop() || "image").replace(/\.[a-z0-9]+$/i, "").replace(/^[0-9a-f]{8}-/, "");
      await onDone(new File([blob], `${base}-crop.png`, { type: "image/png" }), replace);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not crop.");
      setBusy("");
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/70 p-3" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <p className="flex items-center gap-2 font-semibold text-slate-800"><Crop size={17} /> Crop image</p>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={16} /></button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-4 py-2.5">
          {RATIOS.map((x) => (
            <button
              key={x.label}
              onClick={() => {
                setRatio(x.r);
                fit(x.r);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${ratio === x.r ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
            >
              {x.label}
            </button>
          ))}
          <button onClick={() => fit(ratio)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"><RotateCcw size={13} /> Reset</button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:20px_20px] p-4">
          <div className="relative mx-auto w-fit select-none touch-none" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={url}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                const n = { w: el.naturalWidth, h: el.naturalHeight };
                setNat(n);
                setScale(el.clientWidth / n.w);
                fit(ratio, n);
              }}
              className="block max-h-[60vh] max-w-full"
            />
            {box && nat && (
              <>
                <div className="pointer-events-none absolute inset-0 bg-black/45" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0,${box.x * scale}px ${box.y * scale}px,${box.x * scale}px ${(box.y + box.h) * scale}px,${(box.x + box.w) * scale}px ${(box.y + box.h) * scale}px,${(box.x + box.w) * scale}px ${box.y * scale}px,${box.x * scale}px ${box.y * scale}px)` }} />
                <div
                  onPointerDown={(e) => onDown(e, "move")}
                  className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]"
                  style={{ left: box.x * scale, top: box.y * scale, width: box.w * scale, height: box.h * scale }}
                >
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-white/30" />)}
                  </div>
                  {(["nw", "ne", "sw", "se"] as const).map((c) => (
                    <span
                      key={c}
                      onPointerDown={(e) => onDown(e, c)}
                      className={`absolute h-4 w-4 rounded-sm border-2 border-emerald-600 bg-white ${c === "nw" ? "-left-2 -top-2 cursor-nwse-resize" : c === "ne" ? "-right-2 -top-2 cursor-nesw-resize" : c === "sw" ? "-bottom-2 -left-2 cursor-nesw-resize" : "-bottom-2 -right-2 cursor-nwse-resize"}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3">
          <span className="text-xs text-slate-500">{box ? `${box.w} × ${box.h} px` : "Loading…"}</span>
          {err && <span className="text-xs text-rose-600">{err}</span>}
          <div className="ml-auto flex flex-wrap gap-2">
            <button disabled={!box || !!busy} onClick={() => save(false)} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50">
              {busy === "new" && <Loader2 size={14} className="animate-spin" />} Save as new image
            </button>
            <button disabled={!box || !!busy} onClick={() => save(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {busy === "replace" && <Loader2 size={14} className="animate-spin" />} Replace everywhere
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

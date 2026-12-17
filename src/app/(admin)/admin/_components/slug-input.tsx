"use client";

import { useState } from "react";
import { Lock, Unlock } from "lucide-react";

/**
 * URL slug/handle field that locks existing live URLs by default so a non-technical
 * editor cannot accidentally break Google-indexed links.
 */
export function SlugInput({
  prefix,
  value,
  onChange,
  placeholder,
  lockedByDefault = false,
}: {
  prefix: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  lockedByDefault?: boolean;
}) {
  const [unlocked, setUnlocked] = useState(!lockedByDefault);

  function toggleUnlock() {
    if (unlocked) {
      setUnlocked(false);
      return;
    }
    if (
      window.confirm(
        "Changing a live URL can break existing Google links unless you add a redirect in Admin → Redirects. Unlock this URL to edit?",
      )
    ) {
      setUnlocked(true);
    }
  }

  return (
    <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-sm focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
      <span className="select-none border-r border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-400">
        {prefix}
      </span>
      <input
        value={value}
        readOnly={!unlocked}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2 font-mono text-xs outline-none ${
          unlocked ? "bg-white text-slate-900" : "cursor-not-allowed bg-slate-50 text-slate-500"
        }`}
      />
      {lockedByDefault && (
        <button
          type="button"
          onClick={toggleUnlock}
          className="inline-flex shrink-0 items-center gap-1 border-l border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-emerald-700"
          title={unlocked ? "Lock URL" : "Unlock URL to edit"}
        >
          {unlocked ? <Unlock size={12} /> : <Lock size={12} />}
          {unlocked ? "Lock" : "Edit"}
        </button>
      )}
    </div>
  );
}

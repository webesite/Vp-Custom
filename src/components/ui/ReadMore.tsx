"use client";

import { useState } from "react";

/**
 * `[data-j1-readmore]` toggle (juul1-info, product description): clamps on mobile only.
 * The rich text must be direct children of the content div (its `space-y-*`
 * applies to them), so the fade overlay is appended to the same HTML string.
 */
export function ReadMore({ contentClass, html, moreLabel, lessLabel, fadeClass, buttonClass }: { contentClass: string; html: string; moreLabel: string; lessLabel: string; fadeClass: string; buttonClass: string }) {
  const [open, setOpen] = useState(false);
  const fade = `<div class="${fadeClass}${open ? " hidden" : ""}" data-j1-readmore-fade aria-hidden="true"></div>`;
  return (
    <>
      <div className={open ? contentClass.replace(/\bmax-h-56\b ?/, "") : contentClass} data-j1-readmore-content dangerouslySetInnerHTML={{ __html: html + fade }} />
      <button type="button" className={buttonClass} data-j1-readmore-toggle aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? lessLabel : moreLabel}
      </button>
    </>
  );
}

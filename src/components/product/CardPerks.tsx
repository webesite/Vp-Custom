"use client";

import { useStoreUi } from "@/components/ui/StoreUi";

/** What a buyer wants to know before ordering (Admin → Settings → Cart drawer & cards). */
export function CardPerks() {
  const { card } = useStoreUi();
  if (!card.showPerks || !card.perksText) return null;
  return (
    <p className="vp-bsx-perks">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></svg>
      {card.perksText}
    </p>
  );
}

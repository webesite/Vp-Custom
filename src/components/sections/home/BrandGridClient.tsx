"use client";

import type { ReactNode } from "react";
import { LoadMore } from "@/components/ui/LoadMore";

/** Brand tiles: two rows at first, "Load more" adds two more rows in place (no page change). */
export function BrandGridClient({ items, rows, label }: { items: ReactNode[]; rows: number; label: string }) {
  return <LoadMore as="ul" className="vp-brands__grid" items={items} rows={Math.max(1, rows)} min={4} fallback={8} label={label} />;
}

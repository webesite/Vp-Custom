"use client";

import { createContext, useContext, type ReactNode } from "react";
import { STORE_UI_DEFAULTS, type StoreUi } from "@/lib/store-ui";

const Ctx = createContext<StoreUi>(STORE_UI_DEFAULTS);

/** Shop texts from Admin → Settings, available to every client component. */
export function StoreUiProvider({ value, children }: { value: StoreUi; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStoreUi = () => useContext(Ctx);

/** A product-card button text: the admin setting when set, else the section's own label (works inside server-rendered cards). */
export function CardText({ k, fallback }: { k: "addLabel" | "chooseLabel" | "soldOutLabel"; fallback: string }) {
  return <>{useStoreUi().cardSet[k] || fallback}</>;
}

import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";

/** description / homeTitle = Shopify Preferences "Homepage meta description" / "Homepage title". */
export type Shop = { name: string; homeTitle: string; description: string; currency: string; email: string; phone: string };
export type MoneyFormats = { money: string; moneyWithCurrency: string };
export type CheckoutSettings = { shippingFee: number; freeShippingOver: number; minOrder: number };

const DEFAULTS = {
  shop: { name: "Vape Pods", homeTitle: "", description: "", currency: "AED", email: "", phone: "" } as Shop,
  money_formats: { money: "Dhs. {{amount}}", moneyWithCurrency: "Dhs. {{amount}} AED" } as MoneyFormats,
  checkout: { shippingFee: 0, freeShippingOver: 0, minOrder: 0 } as CheckoutSettings,
};
type Key = keyof typeof DEFAULTS;

/** Store settings (settings table), merged over defaults. */
export const getSetting = cached(
  async <K extends Key>(key: K): Promise<(typeof DEFAULTS)[K]> => {
    const rows = await sql<{ value: Partial<(typeof DEFAULTS)[K]> }>("SELECT value FROM settings WHERE key = $1", [key]);
    return { ...DEFAULTS[key], ...(rows[0]?.value ?? {}) };
  },
  "setting",
  [TAGS.shop],
) as <K extends Key>(key: K) => Promise<(typeof DEFAULTS)[K]>;

export const getShop = cache(() => getSetting("shop"));
/** Shop money formats (admin → Settings). */
export const getMoneyFormats = cache(() => getSetting("money_formats"));
export const getCheckoutSettings = cache(() => getSetting("checkout"));

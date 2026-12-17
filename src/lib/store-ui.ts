/** Shop texts and layout values managed in Admin → Settings → "Cart drawer & cards" and "Theme". Empty = default below. */
export type StoreUi = {
  cart: {
    title: string;
    countText: string;
    freeText: string;
    progressText: string;
    checkoutLabel: string;
    trustText: string;
    showTrust: boolean;
    emptyTitle: string;
    emptyText: string;
    emptyButton: string;
    emptyLink: string;
  };
  card: {
    addLabel: string;
    chooseLabel: string;
    soldOutLabel: string;
    perksText: string;
    showPerks: boolean;
  };
  /** Button texts the admin set; they win over each section's own label. */
  cardSet: Partial<Record<"addLabel" | "chooseLabel" | "soldOutLabel", string>>;
};

export const STORE_UI_DEFAULTS: StoreUi = {
  cart: {
    title: "Shopping Cart",
    countText: "in your cart",
    freeText: "🎉 You get free delivery on this order",
    progressText: "Add {amount} more for free delivery",
    checkoutLabel: "Proceed to Checkout",
    trustText: "Cash on delivery",
    showTrust: true,
    emptyTitle: "Your cart is empty",
    emptyText: "Find your next pod kit and it will show up here.",
    emptyButton: "Start shopping",
    emptyLink: "/collections/pod-systems",
  },
  card: {
    addLabel: "Add to Cart",
    chooseLabel: "Select Options",
    soldOutLabel: "Sold out",
    perksText: "Cash on delivery",
    showPerks: true,
  },
  cardSet: {},
};

const txt = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v.trim() : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

/** Saved settings (site_settings.ui) merged over the defaults. */
export function resolveStoreUi(raw: unknown): StoreUi {
  const r = (raw && typeof raw === "object" ? raw : {}) as { cart?: Record<string, unknown>; card?: Record<string, unknown> };
  const c = r.cart ?? {};
  const k = r.card ?? {};
  const D = STORE_UI_DEFAULTS;
  return {
    cart: {
      title: txt(c.title, D.cart.title),
      countText: txt(c.countText, D.cart.countText),
      freeText: txt(c.freeText, D.cart.freeText),
      progressText: txt(c.progressText, D.cart.progressText),
      checkoutLabel: txt(c.checkoutLabel, D.cart.checkoutLabel),
      trustText: txt(c.trustText, D.cart.trustText),
      showTrust: bool(c.showTrust, D.cart.showTrust),
      emptyTitle: txt(c.emptyTitle, D.cart.emptyTitle),
      emptyText: txt(c.emptyText, D.cart.emptyText),
      emptyButton: txt(c.emptyButton, D.cart.emptyButton),
      emptyLink: txt(c.emptyLink, D.cart.emptyLink),
    },
    card: {
      addLabel: txt(k.addLabel, D.card.addLabel),
      chooseLabel: txt(k.chooseLabel, D.card.chooseLabel),
      soldOutLabel: txt(k.soldOutLabel, D.card.soldOutLabel),
      perksText: txt(k.perksText, D.card.perksText),
      showPerks: bool(k.showPerks, D.card.showPerks),
    },
    cardSet: Object.fromEntries(
      (["addLabel", "chooseLabel", "soldOutLabel"] as const).filter((x) => txt(k[x], "")).map((x) => [x, txt(k[x], "")]),
    ),
  };
}

/** Layout values (Admin → Theme → Layout & buttons) as CSS variables; only the ones that are set. */
export function layoutCssVars(raw: unknown): string {
  const l = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const px = (v: unknown, min: number, max: number) => {
    const n = Number(String(v ?? "").trim());
    return String(v ?? "").trim() && Number.isFinite(n) ? `${Math.min(max, Math.max(min, Math.round(n)))}px` : "";
  };
  const color = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v.trim()) ? v.trim() : "");
  const vars: [string, string][] = [
    ["--vp-logo-h", px(l.logoDesktop, 24, 140)],
    ["--vp-sec-pad", px(l.sectionGap, 0, 160)],
    ["--vp-sec-pad-m", px(l.sectionGapMobile, 0, 120)],
    ["--vp-cta", color(l.buttonColor)],
  ];
  const set = vars.filter(([, v]) => v);
  return set.length ? `:root{${set.map(([k, v]) => `${k}:${v}`).join(";")}}` : "";
}

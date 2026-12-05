/** A rating field: a number, `{ rating }`, or Shopify's rating JSON `{"scale_min":"1.0","scale_max":"5.0","value":"4.9"}` (object or string). */
export const starsOf = (v: unknown): number => {
  if (typeof v === "string" && v.trim().startsWith("{")) {
    try {
      v = JSON.parse(v);
    } catch {
      return 0;
    }
  }
  if (v && typeof v === "object") {
    const o = v as { rating?: unknown; value?: unknown };
    return Number(o.rating ?? o.value) || 0;
  }
  return Number(v) || 0;
};

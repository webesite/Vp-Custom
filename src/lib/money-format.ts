/** Shopify `money` filter (works on server and client). */
export function formatMoney(amount: number, format = "Dhs. {{amount}}"): string {
  const fix = (n: number, d: number, thousands: string, dec: string) => {
    const [i, f] = n.toFixed(d).split(".");
    const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    return f ? `${int}${dec}${f}` : int;
  };
  return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k: string) => {
    switch (k) {
      case "amount_no_decimals": return fix(amount, 0, ",", ".");
      case "amount_with_comma_separator": return fix(amount, 2, ".", ",");
      case "amount_no_decimals_with_comma_separator": return fix(amount, 0, ".", ",");
      case "amount_with_apostrophe_separator": return fix(amount, 2, "'", ".");
      default: return fix(amount, 2, ",", ".");
    }
  });
}

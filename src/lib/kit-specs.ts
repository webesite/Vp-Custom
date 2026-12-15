/**
 * Pod kit specs read from the product description's spec lines
 * ("Battery: 1700mAh Max output: 40W Coil resistance: 0.6Ω / 0.8Ω Pod capacity: 2ml Vaping style: MTL / RDL"),
 * grouped into shopper-friendly filter values. Shared by the server (parsing) and the collection filters (ordering).
 */

export type KitSpecs = { battery: number | null; watts: number | null; ohms: number[]; podMl: number[]; styles: string[] };

/** Filter names, in the order they show in the sidebar. */
export const SPEC_FILTERS = ["Vaping style", "Battery", "Power", "Coil resistance", "Pod size"] as const;

const STYLE_LABEL: Record<string, string> = {
  MTL: "MTL · tight, cigarette-like",
  RDL: "RDL · a bit more airy",
  DTL: "DTL · airy, bigger clouds",
};

/** Every filter value in display order (values not listed sort after these). */
export const SPEC_VALUE_ORDER: string[] = [
  ...Object.values(STYLE_LABEL),
  "Under 1500 mAh", "1500–1999 mAh", "2000 mAh+ · all day",
  "Up to 30W · smooth", "31–40W", "Over 40W · strong",
  "Under 0.6Ω · more vapour", "0.6–0.8Ω · balanced", "0.9Ω+ · more flavour",
  "Up to 2 ml", "Over 2 ml",
];

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
/** The value after "Label:" up to the next "Word word:" label. */
const field = (t: string, label: RegExp) => {
  const m = t.match(new RegExp(`(?:${label.source})\\s*:\\s*(.+?)(?=\\s+[A-Z][A-Za-z ]{2,20}:|$)`, "i"));
  return m?.[1] ?? "";
};
const nums = (s: string, unit: RegExp) =>
  [...s.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unit.source}`, "gi"))].map((m) => Number(m[1])).filter(Number.isFinite);

export function parseKitSpecs(descriptionHtml: string): KitSpecs {
  const t = text(descriptionHtml || "");
  const battery = nums(field(t, /Battery/) || t, /mAh/)[0] ?? null;
  const watts = nums(field(t, /Max(?:imum)? output|Output|Power/), /W\b/)[0] ?? null;
  const ohms = nums(field(t, /Coil resistance|Resistance/), /(?:Ω|ohm)/);
  const podMl = nums(field(t, /Pod capacity|Capacity/), /ml/);
  const styleText = field(t, /Vaping style|Draw style|Style/).toUpperCase();
  const styles = ["MTL", "RDL", "DTL"].filter((s) => new RegExp(`\\b${s}\\b`).test(styleText) || (s === "DTL" && /\bDL\b/.test(styleText)));
  return { battery: battery && battery >= 200 && battery <= 10000 ? battery : null, watts: watts && watts <= 250 ? watts : null, ohms, podMl, styles };
}

/** Filter values per filter name for one kit (a kit can match several values, e.g. MTL and RDL). */
export function specFilterValues(sp: KitSpecs): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const add = (name: string, vals: string[]) => {
    const v = [...new Set(vals)];
    if (v.length) out[name] = v;
  };
  add("Vaping style", sp.styles.map((s) => STYLE_LABEL[s]));
  if (sp.battery != null) add("Battery", [sp.battery < 1500 ? "Under 1500 mAh" : sp.battery < 2000 ? "1500–1999 mAh" : "2000 mAh+ · all day"]);
  if (sp.watts != null) add("Power", [sp.watts <= 30 ? "Up to 30W · smooth" : sp.watts <= 40 ? "31–40W" : "Over 40W · strong"]);
  add("Coil resistance", sp.ohms.map((o) => (o < 0.6 ? "Under 0.6Ω · more vapour" : o <= 0.8 ? "0.6–0.8Ω · balanced" : "0.9Ω+ · more flavour")));
  add("Pod size", sp.podMl.map((ml) => (ml <= 2 ? "Up to 2 ml" : "Over 2 ml")));
  return out;
}

export type SpecCard = { key: "battery" | "power" | "pod" | "coil" | "charging" | "style"; label: string; value: string };

/** Key specs as display cards for the product page (only the ones the description actually states). */
export function kitSpecCards(descriptionHtml: string): SpecCard[] {
  const sp = parseKitSpecs(descriptionHtml);
  const t = text(descriptionHtml || "");
  const charging = field(t, /Charging|Charge/).replace(/[.;,]\s*$/, "").trim().slice(0, 24);
  const cards: SpecCard[] = [];
  if (sp.battery) cards.push({ key: "battery", label: "Battery", value: `${sp.battery.toLocaleString("en-US")} mAh` });
  if (sp.watts) cards.push({ key: "power", label: "Max output", value: `${sp.watts}W` });
  if (sp.podMl.length) cards.push({ key: "pod", label: "Pod capacity", value: `${[...new Set(sp.podMl)].join(" / ")} ml` });
  if (sp.ohms.length) cards.push({ key: "coil", label: "Coil", value: `${[...new Set(sp.ohms)].join(" / ")}Ω` });
  if (charging) cards.push({ key: "charging", label: "Charging", value: charging });
  if (sp.styles.length) cards.push({ key: "style", label: "Vaping style", value: sp.styles.join(" / ") });
  return cards;
}

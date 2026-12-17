/**
 * Pod kit specs read from the product description's spec lines
 * ("Battery: 1700mAh Max output: 40W Coil resistance: 0.6Ω / 0.8Ω Pod capacity: 2ml Vaping style: MTL / RDL"),
 * grouped into shopper-friendly filter values. Shared by the server (parsing) and the collection filters (ordering).
 */

export type KitSpecs = { battery: number | null; watts: number | null; ohms: number[]; podMl: number[]; styles: string[] };
export type CustomSpecRow = { name?: string; value?: string; icon?: string };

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
const nums = (s: string, unit: RegExp) => {
  const clean = s.replace(/,/g, "");
  return [...clean.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unit.source}`, "gi"))]
    .map((m) => Number(m[1]))
    .filter(Number.isFinite);
};

function parseOhms(s: string): number[] {
  const direct = nums(s, /(?:Ω|ohm)/);
  const ranges = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:Ω|ohm)?\s*[–-]\s*(\d+(?:\.\d+)?)\s*(?:Ω|ohm)/gi)];
  for (const r of ranges) {
    const lo = Number(r[1]);
    const hi = Number(r[2]);
    if (Number.isFinite(lo) && Number.isFinite(hi) && hi > lo) {
      if (lo <= 0.7 && hi >= 0.7) direct.push(0.7);
      if (lo < 0.6) direct.push(lo);
      if (hi >= 0.9) direct.push(hi);
    }
  }
  return [...new Set(direct)].filter((n) => n > 0 && n <= 5);
}

export function parseKitSpecs(descriptionHtml: string): KitSpecs {
  const t = text(descriptionHtml || "");
  const battery = nums(field(t, /Battery/) || t, /mAh/)[0] ?? null;
  const wNums = nums(field(t, /Max(?:imum)? output|Output|Power/) || t, /W\b/).filter((w) => w >= 1 && w <= 250);
  const watts = wNums.length ? Math.max(...wNums) : null;
  const ohms = parseOhms(field(t, /Coil resistance|Resistance/) || t);
  const podMl = nums(field(t, /Pod capacity|Capacity/) || t, /ml/).filter((ml) => ml > 0 && ml <= 30);
  const styleText = (field(t, /Vaping style|Draw style|Style/) || t).toUpperCase();
  const styles = ["MTL", "RDL", "DTL"].filter((s) => new RegExp(`\\b${s}\\b`).test(styleText) || (s === "DTL" && /\bDL\b/.test(styleText)));
  return { battery: battery && battery >= 200 && battery <= 10000 ? battery : null, watts, ohms, podMl, styles };
}

/**
 * Parse kit specs primarily from structured Admin metafields (`vape.custom_specs` + standard `vape.*`),
 * falling back to regex extraction from `descriptionHtml`.
 */
export function parseKitSpecsFromMetafields(
  customSpecs: CustomSpecRow[] | null | undefined,
  stdMeta: Record<string, string> | null | undefined,
  descriptionHtml = "",
): KitSpecs {
  const rows = Array.isArray(customSpecs) ? customSpecs : [];
  const findVals = (iconKey: string, nameRe: RegExp) =>
    rows
      .filter((r) => (r?.icon === iconKey || (r?.name && nameRe.test(r.name))) && r.value)
      .map((r) => String(r.value))
      .join(" ");

  const fallback = parseKitSpecs(descriptionHtml);

  const batStr = findVals("battery", /battery/i) || stdMeta?.battery_capacity || "";
  const batNum = nums(batStr, /mAh/).find((b) => b >= 200 && b <= 10000) ?? null;
  const battery = batNum ?? fallback.battery;

  const watStr = findVals("power", /watt|output|power/i);
  const watNums = nums(watStr, /W\b/).filter((w) => w >= 1 && w <= 250);
  const watts = watNums.length ? Math.max(...watNums) : fallback.watts;

  const ohmStr = findVals("coil", /coil|pod|ohm|resist/i) || stdMeta?.coil_type || "";
  const parsedOhms = parseOhms(ohmStr);
  const ohms = parsedOhms.length ? parsedOhms : fallback.ohms;

  const mlStr = findVals("pod", /capacity|pod.*size|liquid/i) || stdMeta?.e_liquid_capacity || "";
  const parsedMl = nums(mlStr, /ml/).filter((ml) => ml > 0 && ml <= 30);
  const podMl = parsedMl.length ? [...new Set(parsedMl)] : fallback.podMl;

  const styleRaw =
    findVals("style", /style|airflow|draw/i) ||
    rows.map((r) => `${r?.name ?? ""} ${r?.value ?? ""}`).join(" ");
  const styleUpper = styleRaw.toUpperCase();
  const parsedStyles = ["MTL", "RDL", "DTL"].filter(
    (s) => new RegExp(`\\b${s}\\b`).test(styleUpper) || (s === "DTL" && /\bDL\b/.test(styleUpper)),
  );
  const styles = parsedStyles.length ? parsedStyles : fallback.styles;

  return { battery, watts, ohms, podMl, styles };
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

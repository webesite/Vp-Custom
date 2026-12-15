/** Icons for product spec rows. Admin picks one per spec ("auto" guesses from the spec name). */
export const SPEC_ICONS: Record<string, { label: string; svg: string }> = {
  battery: { label: "Battery", svg: '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2M6 11v2M10 11v2"/>' },
  power: { label: "Power / lightning", svg: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>' },
  pod: { label: "Liquid drop", svg: '<path d="M12 2.7s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z"/>' },
  coil: { label: "Coil / settings", svg: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>' },
  charging: { label: "Charging plug", svg: '<path d="M7 2v6M17 2v6M5 8h14v4a7 7 0 0 1-14 0V8zM12 19v3"/>' },
  style: { label: "Airflow / draw", svg: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>' },
  brand: { label: "Tag / brand", svg: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/>' },
  puffs: { label: "Puffs / cloud", svg: '<path d="M17.5 19H8a5 5 0 1 1 1.1-9.9A6 6 0 0 1 20.6 11 4 4 0 0 1 17.5 19z"/>' },
  nicotine: { label: "Nicotine / flask", svg: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>' },
  flavour: { label: "Flavour / leaf", svg: '<path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-10 16"/><path d="M4 21c4-4 7-7 10-10"/>' },
  screen: { label: "Screen / display", svg: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>' },
  size: { label: "Size / ruler", svg: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z"/><path d="M7.5 10.5 9 12M10.5 7.5 12 9M13.5 4.5 15 6M4.5 13.5 6 15"/>' },
  material: { label: "Material / box", svg: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>' },
  shield: { label: "Shield / safety", svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
  weight: { label: "Weight / scale", svg: '<path d="M12 3v18M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0L5 7zM19 7l-3 7a3.5 3.5 0 0 0 6 0l-3-7zM8 21h8"/>' },
  activation: { label: "Activation / button", svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>' },
  check: { label: "Tick", svg: '<path d="M20 6 9 17l-5-5"/>' },
};

/** Ready-made spec types the admin can add with one click (none are shown unless added). */
export const SPEC_PRESETS: { name: string; icon: string; hint: string }[] = [
  { name: "Battery", icon: "battery", hint: "e.g. 1,000 mAh" },
  { name: "Capacity", icon: "pod", hint: "e.g. 2 ml" },
  { name: "Wattage", icon: "power", hint: "e.g. 5–30W" },
  { name: "Resistance", icon: "coil", hint: "e.g. 0.6Ω / 1.0Ω" },
  { name: "Charging", icon: "charging", hint: "e.g. Type-C, 1A" },
  { name: "Airflow", icon: "style", hint: "e.g. Adjustable" },
  { name: "Dimensions", icon: "size", hint: "e.g. 110 × 24 × 13 mm" },
  { name: "Weight", icon: "weight", hint: "e.g. 45 g" },
  { name: "Material", icon: "material", hint: "e.g. Aluminium alloy" },
  { name: "Activation", icon: "activation", hint: "e.g. Draw / button" },
  { name: "Display", icon: "screen", hint: "e.g. 0.96\" TFT screen" },
  { name: "Puffs", icon: "puffs", hint: "e.g. 6,000 puffs" },
];
export const SPEC_ICON_KEYS = Object.keys(SPEC_ICONS);

/** Best icon for a spec name when the admin left it on "auto". */
export function guessSpecIcon(name: string): string {
  const n = name.toLowerCase();
  if (/brand|maker/.test(n)) return "brand";
  if (/batter|mah/.test(n)) return "battery";
  if (/charg|usb|type-c/.test(n)) return "charging";
  if (/puff/.test(n)) return "puffs";
  if (/nicotine|strength|mg/.test(n)) return "nicotine";
  if (/flavou?r|taste/.test(n)) return "flavour";
  if (/watt|output|power/.test(n)) return "power";
  if (/coil|ohm|resist/.test(n)) return "coil";
  if (/pod|capacity|liquid|ml\b|tank/.test(n)) return "pod";
  if (/airflow|draw|style|mtl|dtl/.test(n)) return "style";
  if (/resist/.test(n)) return "coil";
  if (/screen|display/.test(n)) return "screen";
  if (/weight|gram/.test(n)) return "weight";
  if (/activation|button|auto.?draw/.test(n)) return "activation";
  if (/size|dimension|length/.test(n)) return "size";
  if (/material|body|alloy|metal/.test(n)) return "material";
  if (/safe|protect|warrant/.test(n)) return "shield";
  return "check";
}

export function specIconSvg(key: string | undefined, name: string): string {
  const k = key && key !== "auto" && SPEC_ICONS[key] ? key : guessSpecIcon(name);
  return SPEC_ICONS[k].svg;
}

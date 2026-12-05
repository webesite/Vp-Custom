import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";
import type { MetaObject } from "@/lib/data/metafields";
import { escapeHtml, newlineToBr } from "@/lib/liquid";
import { SpecCard } from "./SpecCard";

const VAPE_SPEC_META: { key: string; label: string; icon: string }[] = [
  { key: "puffs", label: "Puff Count", icon: "zap" },
  { key: "puff_range", label: "Puff Range", icon: "zap" },
  { key: "nicotine_strength", label: "Nicotine Strength", icon: "droplet" },
  { key: "battery_capacity", label: "Battery Capacity", icon: "battery" },
  { key: "charging_type", label: "Charging", icon: "zap" },
  { key: "e_liquid_capacity", label: "E-Liquid Capacity", icon: "droplet" },
  { key: "coil_type", label: "Coil Type", icon: "activity" },
  { key: "activation", label: "Activation", icon: "activity" },
  { key: "vg_pg_ratio", label: "VG / PG Ratio", icon: "droplet" },
  { key: "flavor_family", label: "Flavor Family", icon: "droplet" },
  { key: "sweetness", label: "Sweetness", icon: "shield" },
  { key: "cooling", label: "Cooling", icon: "shield" },
  { key: "throat_hit", label: "Throat Hit", icon: "activity" },
  { key: "top_note", label: "Top Note", icon: "droplet" },
  { key: "heart_note", label: "Heart Note", icon: "droplet" },
  { key: "base_note", label: "Base Note", icon: "droplet" },
];

/** sections/juul1-product-specs.liquid — Universal Admin vape.* specs win over custom.product_specs / section data. */
export default async function ProductSpecs({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const mf = product?.metafields ?? {};
  const siteSettings = await getSiteSettings();
  const specOrder = siteSettings.productPage?.specOrder ?? [];

  const pick = (key: string) => {
    const v = mf[`custom.specs_${key}`];
    return v != null && v !== "" ? String(v) : str(s, key);
  };

  // 1. Universal Admin vape.* specs + vape.custom_specs
  const orderedMeta = [...VAPE_SPEC_META].sort((a, b) => {
    const ia = specOrder.indexOf(a.key);
    const ib = specOrder.indexOf(b.key);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const vapeSpecs: { key: string; icon: string; label: string; value: string }[] = [];
  for (const def of orderedMeta) {
    const raw = mf[`vape.${def.key}`];
    if (raw != null && String(raw).trim() !== "") {
      vapeSpecs.push({ key: `vape-${def.key}`, icon: def.icon, label: def.label, value: String(raw).trim() });
    }
  }
  const customSpecsRaw = mf["vape.custom_specs"];
  if (Array.isArray(customSpecsRaw)) {
    for (let i = 0; i < customSpecsRaw.length; i++) {
      const item = customSpecsRaw[i] as { name?: string; value?: string };
      if (item?.name && item?.value) {
        vapeSpecs.push({ key: `vape-custom-${i}`, icon: "shield", label: String(item.name), value: String(item.value) });
      }
    }
  }

  // 2. Fallback to custom.product_specs metaobjects, then template blocks
  const metaSpecs = Array.isArray(mf["custom.product_specs"]) ? (mf["custom.product_specs"] as MetaObject[]) : [];
  const specs = vapeSpecs.length
    ? vapeSpecs
    : metaSpecs.length
      ? metaSpecs.map((m) => ({ key: m.id, icon: String(m.fields.icon ?? ""), label: String(m.fields.label ?? ""), value: String(m.fields.spec_value ?? "") }))
      : orderedBlocks(section).map((b) => ({ key: b.id, icon: str(b.settings, "icon"), label: str(b.settings, "label"), value: str(b.settings, "value") }));

  const multiline = (t: string) => newlineToBr(escapeHtml(t));

  return (
    <section className="py-16 md:py-28 border-y bg-zinc-50/50 border-zinc-200 relative overflow-hidden text-zinc-900 text-left">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] rounded-full blur-[120px] opacity-20 bg-success"></div>
        <div className="absolute bottom-[10%] -left-[10%] w-[40%] h-[40%] rounded-full blur-[100px] opacity-20 bg-success-light"></div>
      </div>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-12 relative z-10">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-center lg:items-start">
          <div className="lg:w-1/3 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border bg-white border-zinc-200 shadow-sm">
              <svg className="w-4 h-4 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-zinc-700">{pick("eyebrow")}</span>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.1] text-zinc-950">
              {pick("heading_top")} <br className="hidden lg:block" />
              <span className="inline-block pr-1 text-transparent bg-clip-text bg-gradient-to-r from-success to-success-dark">{pick("heading_accent")}</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-zinc-600">
              <span dangerouslySetInnerHTML={{ __html: multiline(pick("subtitle_before")) }} /> <strong className="text-zinc-900">{product?.title ?? ""}</strong> <span dangerouslySetInnerHTML={{ __html: multiline(pick("subtitle_after")) }} />
            </p>
          </div>
          <div className="lg:w-2/3 w-full grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {specs.map((sp) => (
              <SpecCard key={sp.key} icon={sp.icon} label={sp.label} value={sp.value} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

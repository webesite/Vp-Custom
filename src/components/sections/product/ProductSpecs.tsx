import type { SectionProps } from "../index";
import { getSiteSettings } from "@/lib/data/site-config";
import type { MetaObject } from "@/lib/data/metafields";
import { guessSpecIcon, specIconSvg } from "@/lib/spec-icons";

const VAPE_SPEC_META: { key: string; label: string; icon: string; cat: string }[] = [
  { key: "puffs", label: "Puff Count", icon: "zap", cat: "puffs" },
  { key: "puff_range", label: "Puff Range", icon: "zap", cat: "puffs" },
  { key: "nicotine_strength", label: "Nicotine Strength", icon: "droplet", cat: "nicotine" },
  { key: "battery_capacity", label: "Battery Capacity", icon: "battery", cat: "battery" },
  { key: "charging_type", label: "Charging", icon: "zap", cat: "charging" },
  { key: "e_liquid_capacity", label: "E-Liquid Capacity", icon: "droplet", cat: "pod" },
  { key: "coil_type", label: "Coil Type", icon: "activity", cat: "coil" },
  { key: "activation", label: "Activation", icon: "activity", cat: "activation" },
  { key: "vg_pg_ratio", label: "VG / PG Ratio", icon: "droplet", cat: "pod" },
  { key: "flavor_family", label: "Flavor Family", icon: "droplet", cat: "flavour" },
  { key: "sweetness", label: "Sweetness", icon: "shield", cat: "shield" },
  { key: "cooling", label: "Cooling", icon: "shield", cat: "shield" },
  { key: "throat_hit", label: "Throat Hit", icon: "activity", cat: "activation" },
  { key: "top_note", label: "Top Note", icon: "droplet", cat: "flavour" },
  { key: "heart_note", label: "Heart Note", icon: "droplet", cat: "flavour" },
  { key: "base_note", label: "Base Note", icon: "droplet", cat: "flavour" },
];

/** Product page specification table. Sources, in order: vape.* fields, custom.product_specs. Hidden when there are none. */
export default async function ProductSpecs({ ctx }: SectionProps) {
  const product = ctx?.product;
  const mf = product?.metafields ?? {};
  const siteSettings = await getSiteSettings();
  const specOrder = siteSettings.productPage?.specOrder ?? [];

  // 1. Parse vape.custom_specs first so standard Bulk-Editor keys don't duplicate it
  const customSpecsRaw = mf["vape.custom_specs"];
  const customRows: { key: string; label: string; value: string; icon?: string }[] = Array.isArray(customSpecsRaw)
    ? (customSpecsRaw as { name?: unknown; value?: unknown; icon?: unknown }[])
        .map((item, i) => ({
          key: `vape-custom-${i}`,
          label: item?.name != null ? String(item.name).trim() : "",
          value: item?.value != null ? String(item.value).trim() : "",
          icon: item?.icon != null ? String(item.icon) : undefined,
        }))
        .filter((r) => r.label && r.value)
    : [];

  const coveredCategories = new Set<string>();
  const coveredLabels = new Set<string>();
  for (const r of customRows) {
    coveredLabels.add(r.label.toLowerCase());
    const cat = r.icon && r.icon !== "auto" ? r.icon : guessSpecIcon(r.label);
    coveredCategories.add(cat);
  }

  const orderedMeta = [...VAPE_SPEC_META].sort((a, b) => {
    const ia = specOrder.indexOf(a.key);
    const ib = specOrder.indexOf(b.key);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const stdRows: { key: string; label: string; value: string; icon?: string }[] = [];
  for (const def of orderedMeta) {
    const raw = mf[`vape.${def.key}`];
    const value = raw != null ? String(raw).trim() : "";
    if (!value) continue;
    if (customRows.length > 0) {
      if (coveredLabels.has(def.label.toLowerCase()) || coveredCategories.has(def.cat)) continue;
    }
    stdRows.push({ key: `vape-${def.key}`, label: def.label, value, icon: undefined });
  }

  const vapeRows = customRows.length > 0 ? [...customRows, ...stdRows] : stdRows;

  // 2. Fallback: custom.product_specs (never auto-pick from descriptionHtml)
  const metaSpecs = Array.isArray(mf["custom.product_specs"]) ? (mf["custom.product_specs"] as MetaObject[]) : [];
  const rows = (
    vapeRows.length
      ? vapeRows
      : metaSpecs.length
        ? metaSpecs.map((m) => ({ key: m.id, label: String(m.fields.label ?? ""), value: String(m.fields.spec_value ?? ""), icon: undefined as string | undefined }))
        : []
  ).filter((r) => r.label.trim() && r.value.trim());
  if (!rows.length) return null;

  return (
    <section id="specifications" className="vp-spec-sec">
      <div className="vp-spec">
        <div className="vp-spec__head">
          <div>
            <span className="vp-spec__eyebrow">Tech specs</span>
            <h2>Specifications</h2>
          </div>
          {product?.title && <p>{product.title}</p>}
        </div>
        <dl className="vp-spec__grid">
          {rows.map((r) => (
            <div key={r.key} className="vp-spec__row">
              <dt>
                <span className="vp-spec__ic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: specIconSvg(r.icon, r.label) }} />
                </span>
                {r.label}
              </dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

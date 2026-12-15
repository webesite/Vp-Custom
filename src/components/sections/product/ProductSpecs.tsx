import type { SectionProps } from "../index";
import { getSiteSettings } from "@/lib/data/site-config";
import type { MetaObject } from "@/lib/data/metafields";
import { kitSpecCards } from "@/lib/kit-specs";
import { specIconSvg } from "@/lib/spec-icons";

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

/** Product page specification table. Sources, in order: vape.* fields, custom.product_specs, then the specs the description states. Hidden when there are none. */
export default async function ProductSpecs({ ctx }: SectionProps) {
  const product = ctx?.product;
  const mf = product?.metafields ?? {};
  const siteSettings = await getSiteSettings();
  const specOrder = siteSettings.productPage?.specOrder ?? [];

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

  // 2. custom.product_specs, 3. specs stated in the description (never the theme's JUUL sample blocks)
  const metaSpecs = Array.isArray(mf["custom.product_specs"]) ? (mf["custom.product_specs"] as MetaObject[]) : [];
  const rows = (
    vapeSpecs.length
      ? vapeSpecs.map((x) => ({ key: x.key, label: x.label, value: x.value, icon: x.key.startsWith("vape-custom-") ? (customSpecsRaw as { icon?: string }[])[Number(x.key.slice(12))]?.icon : undefined }))
      : metaSpecs.length
        ? metaSpecs.map((m) => ({ key: m.id, label: String(m.fields.label ?? ""), value: String(m.fields.spec_value ?? ""), icon: undefined as string | undefined }))
        : kitSpecCards(product?.descriptionHtml ?? "").map((c) => ({ key: c.key, label: c.label, value: c.value, icon: c.key as string | undefined }))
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

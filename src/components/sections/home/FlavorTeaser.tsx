import type { SectionProps } from "../index";
import { bool, linkUrl, str } from "@/lib/theme/settings";
import { getFlavorsForStore } from "@/lib/data/site-config";
import { findHomeSection } from "./home-sync";
import { FlavorTeaserClient, type Flavor } from "./FlavorTeaserClient";

// Per-slot design tokens baked into sections/flavor-teaser.liquid
const SLOTS = {
  juul2: [
    { accent: "#06B6D4", gradient: "from-cyan-500 to-blue-900" },
    { accent: "#B45309", gradient: "from-amber-700 to-red-950" },
    { accent: "#DB2777", gradient: "from-pink-600 to-rose-950" },
  ],
  juul1: [
    { accent: "#10B981", gradient: "from-cyan-500 to-blue-900" },
    { accent: "#F59E0B", gradient: "from-amber-600 to-orange-950" },
    { accent: "#78716C", gradient: "from-stone-600 to-zinc-950" },
  ],
} as const;

/** sections/flavor-teaser.liquid */
export default async function FlavorTeaser({ section }: SectionProps) {
  const s = section.settings;
  const [dbFlavors, homeSec] = await Promise.all([
    getFlavorsForStore().catch(() => []),
    findHomeSection(["flavorTeaser", "juulProducts"]),
  ]);
  const inStockFlavors = dbFlavors.filter((f) => f.inStock);
  const build = (prefix: "j2" | "j1", device: "juul2" | "juul1", offset: number): Flavor[] =>
    SLOTS[device]
      .map((slot, i) => ({ n: i + 1, slot }))
      .filter(({ n }) => bool(s, `${prefix}_flavor_${n}_enabled`))
      .map(({ n, slot }, i) => {
        const db = inStockFlavors[offset + i];
        return {
          device,
          accent: db?.color || slot.accent,
          gradient: slot.gradient,
          title: db?.name || str(s, `${prefix}_flavor_${n}_title`),
          badge: str(s, `${prefix}_flavor_${n}_badge`),
          slogan: str(s, `${prefix}_flavor_${n}_slogan`),
          desc: str(s, `${prefix}_flavor_${n}_desc`),
          strength: str(s, `${prefix}_flavor_${n}_strength`),
          pack: str(s, `${prefix}_flavor_${n}_pack`),
          url: linkUrl(str(s, `${prefix}_flavor_${n}_url`), "/collections/all"),
        };
      });
  return (
    <>
      {/* flavor-teaser.liquid starts with a BOM, which renders as a line box above the section on the live store. */}
      {"﻿"}
    <FlavorTeaserClient
      sectionId={section.id}
      eyebrow={homeSec?.fields.badge_text?.trim() || str(s, "eyebrow")}
      heading={homeSec?.fields.title?.trim() || str(s, "heading")}
      subheading={homeSec?.fields.subtitle?.trim() || str(s, "subheading")}
      tabJuul2={str(s, "tab_juul2_label")}
      tabJuul1={str(s, "tab_juul1_label")}
      cta={str(s, "cta_label")}
      labelNicotine={str(s, "label_nicotine")}
      labelPack={str(s, "label_pack_size")}
      juul2={build("j2", "juul2", 0)}
      juul1={build("j1", "juul1", 3)}
    />
    </>
  );
}

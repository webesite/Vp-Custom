import type { SectionData } from "@/lib/theme/types";
import { SECTIONS, type PageContext } from "./index";

/** Mirrors Shopify's `<div id="shopify-section-…" class="shopify-section">` wrapper. */
export function SectionRenderer({ sections, template, ctx }: { sections: SectionData[]; template: string; ctx?: PageContext }) {
  return (
    <>
      {sections.map((section) => {
        const C = SECTIONS[section.type];
        if (!C) {
          if (process.env.NODE_ENV !== "production") console.warn(`[sections] no component for type "${section.type}"`);
          return null;
        }
        return (
          <div key={section.id} id={`shopify-section-template--${template}__${section.id}`} className="shopify-section">
            <C section={section} template={template} ctx={ctx} />
          </div>
        );
      })}
    </>
  );
}

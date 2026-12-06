import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { bool, imageUrl, linkUrl, num, str } from "@/lib/theme/settings";
import { getContentItems } from "@/lib/data/site-config";
import { HeroClient, type HeroSlide } from "./HeroClient";

/** sections/hero.liquid */
export default async function Hero({ section }: SectionProps) {
  const s = section.settings;
  const themeSlides: HeroSlide[] = orderedBlocks(section).map((b) => ({
    id: b.id,
    badge: str(b.settings, "badge"),
    title: str(b.settings, "title"),
    subtitle: str(b.settings, "subtitle"),
    accent: str(b.settings, "accent_color", "#EF4444"),
    desc: str(b.settings, "desc"),
    cta: str(b.settings, "cta"),
    ctaUrl: linkUrl(str(b.settings, "cta_url"), "/collections/all"),
    finish: str(b.settings, "device_finish", "graphite"),
    specs: [1, 2, 3, 4].map((n) => ({ label: str(b.settings, `spec_${n}_label`), value: str(b.settings, `spec_${n}_value`) })),
    image: str(b.settings, "image") ? imageUrl(str(b.settings, "image"), 900) : "",
  }));

  const dbSlides = await getContentItems("hero_slide").catch(() => []);
  const slides: HeroSlide[] = dbSlides.length
    ? dbSlides.map((m, i) => {
        const fb = themeSlides[i] ?? themeSlides[0];
        return {
          id: m.id,
          badge: m.fields.badge || fb?.badge || "",
          title: m.fields.title || fb?.title || "",
          subtitle: fb?.subtitle || "",
          accent: fb?.accent || "#EF4444",
          desc: m.fields.description || fb?.desc || "",
          cta: m.fields.button_text || fb?.cta || "Shop now",
          ctaUrl: linkUrl(m.fields.button_link || fb?.ctaUrl || "/collections/all", "/collections/all"),
          finish: fb?.finish || "graphite",
          specs: fb?.specs || [],
          image: fb?.image || "",
        };
      })
    : themeSlides;

  return (
    <HeroClient
      sectionId={section.id}
      slides={slides}
      autoplay={bool(s, "autoplay")}
      interval={num(s, "autoplay_speed", 7) * 1000}
      fullLabel={str(s, "full_collection_label")}
      fullUrl={linkUrl(str(s, "full_collection_url"), "/collections/all")}
      backgroundWord={str(s, "background_word")}
    />
  );
}

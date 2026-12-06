import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { bool, imageUrl, linkUrl, num, refHandle, str } from "@/lib/theme/settings";
import { getCollectionProducts } from "@/lib/data/products";
import { getContentItems } from "@/lib/data/site-config";
import { HeroClient, type HeroSide, type HeroSlide } from "./HeroClient";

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

  // two promo cards beside the slider, each filled from a collection unless overridden
  const sideSlots = [1, 2].map((n) => ({ n, handle: refHandle(str(s, `side_${n}_collection`)) })).filter((c) => c.handle);
  const sideData = await Promise.all(sideSlots.map((c) => getCollectionProducts(c.handle, 1).catch(() => ({ collection: null, products: [] }))));
  const sides: HeroSide[] = sideSlots
    .map((c, k) => ({ ...c, ...sideData[k] }))
    .filter((c) => c.collection)
    .map((c) => {
      const own = str(s, `side_${c.n}_image`);
      const first = c.products.find((p) => p.image);
      return {
        id: `side-${c.n}`,
        eyebrow: str(s, `side_${c.n}_eyebrow`),
        title: str(s, `side_${c.n}_title`) || c.collection!.title,
        text: str(s, `side_${c.n}_text`),
        cta: str(s, `side_${c.n}_cta`, "Shop now"),
        url: linkUrl(str(s, `side_${c.n}_url`), c.collection!.url),
        image: own ? imageUrl(own, 500) : first ? imageUrl(first.image!.url, 500) : "",
        tone: c.n === 2 ? "brand" : "light",
      };
    });

  return (
    <HeroClient
      sides={sides}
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

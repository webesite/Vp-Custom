import type { SectionProps } from "../index";
import { bool, imageUrl, linkUrl, num, str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { BannerHeroClient, type BannerSlide } from "./BannerHeroClient";

const srcset = (ref: string, widths: number[]) => widths.map((w) => `${imageUrl(ref, w)} ${w}w`).join(", ");

/** Full-width banner hero: one wide image per slide (separate phone image), with real text and button on top. */
export default function BannerHero({ section }: SectionProps) {
  const s = section.settings;
  const slides: BannerSlide[] = orderedBlocks(section)
    .filter((b) => b.type === "slide" && str(b.settings, "image"))
    .map((b) => {
      const bs = b.settings;
      const desk = str(bs, "image");
      const mob = str(bs, "mobile_image") || desk;
      return {
        id: b.id,
        eyebrow: str(bs, "eyebrow"),
        title: str(bs, "title"),
        subtitle: str(bs, "subtitle"),
        specs: str(bs, "specs"),
        button: str(bs, "button_label"),
        url: linkUrl(str(bs, "link"), "/collections/all"),
        price: str(bs, "price_note"),
        accent: str(bs, "accent", "#10b981"),
        alt: str(bs, "image_alt") || str(bs, "title"),
        desktop: { src: imageUrl(desk, 1920), srcSet: srcset(desk, [960, 1440, 1920]) },
        mobile: { src: imageUrl(mob, 750), srcSet: srcset(mob, [480, 750]) },
      };
    });
  if (!slides.length) return null;
  return (
    <section className="vp-bh" aria-roledescription="carousel" aria-label={str(s, "label", "Featured pod kits")}>
      <BannerHeroClient slides={slides} autoplay={bool(s, "autoplay", true)} interval={Math.max(3, num(s, "interval", 6))} />
    </section>
  );
}

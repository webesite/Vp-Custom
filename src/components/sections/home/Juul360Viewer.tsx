import type { SectionProps } from "../index";
import { imageUrl, str } from "@/lib/theme/settings";
import { Juul360Client } from "./Juul360Client";

/** sections/juul-360-viewer.liquid */
export default function Juul360Viewer({ section }: SectionProps) {
  const s = section.settings;
  return (
    <Juul360Client
      sectionId={section.id}
      text={{ canvasLabel: str(s, "canvas_label"), eyebrow: str(s, "eyebrow"), heading: str(s, "heading"), subheading: str(s, "subheading"), colorLabel: str(s, "color_label") }}
      specs={[1, 2, 3, 4].map((i) => ({ title: str(s, `spec_${i}_title`), desc: str(s, `spec_${i}_desc`) }))}
      image={str(s, "device_image") ? imageUrl(str(s, "device_image"), 900) : ""}
      imageAlt={str(s, "device_image_alt")}
    />
  );
}

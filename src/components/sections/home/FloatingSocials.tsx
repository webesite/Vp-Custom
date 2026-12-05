import type { SectionProps } from "../index";
import { getSiteSettings } from "@/lib/data/site-config";
import { str } from "@/lib/theme/settings";
import { FloatingSocialsClient } from "./FloatingSocialsClient";

/** sections/floating-socials.liquid */
export default async function FloatingSocials({ section }: SectionProps) {
  const s = section.settings;
  const siteSettings = await getSiteSettings();
  const phone = siteSettings.phone || str(s, "phone_number");
  return (
    <FloatingSocialsClient
      uid={`fs-${section.id}`}
      label={str(s, "label")}
      items={[
        { kind: "whatsapp", href: str(s, "whatsapp_url"), label: str(s, "whatsapp_label") },
        { kind: "messenger", href: str(s, "messenger_url"), label: str(s, "messenger_label") },
        { kind: "phone", href: `tel:${phone.replace(/\s+/g, "")}`, label: str(s, "phone_label") },
      ]}
    />
  );
}

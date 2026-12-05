import type { SectionProps } from "../index";
import { assetUrl, str } from "@/lib/theme/settings";
import { imageUrl } from "@/lib/theme/settings";
import { findHomeSection } from "./home-sync";
import { AppIntegrationClient } from "./AppIntegrationClient";

/** sections/app-integration.liquid */
export default async function AppIntegration({ section }: SectionProps) {
  const s = section.settings;
  const homeSec = await findHomeSection(["appIntegration"]);
  const screens = [1, 2, 3].map((n) => {
    const img = str(s, `screen_${n}_image`);
    return {
      label: str(s, `screen_${n}_label`),
      src: img ? imageUrl(img, 540) : assetUrl(`app-screen${n}.png`),
      srcSet: img ? `${imageUrl(img, 352)} 352w, ${imageUrl(img, 540)} 540w` : undefined,
    };
  });
  const features = [1, 2, 3, 4, 5, 6].map((n) => ({ title: str(s, `feature_${n}_title`), desc: str(s, `feature_${n}_desc`) }));
  const t = (k: string) => str(s, k);
  return (
    <AppIntegrationClient
      sectionId={section.id}
      text={{
        eyebrow: homeSec?.fields.badge_text?.trim() || t("eyebrow"),
        heading: homeSec?.fields.title?.trim() || t("heading"),
        headingAccent: t("heading_accent"),
        subheading: homeSec?.fields.subtitle?.trim() || t("subheading"),
        activeBadge: t("active_badge_label"),
        downloadTitle: t("download_title"), downloadDesc: t("download_desc"),
        googlePlayUrl: t("google_play_url"), googlePlayEyebrow: t("google_play_eyebrow"), googlePlayLabel: t("google_play_label"),
        webAppUrl: t("web_app_url"), webAppEyebrow: t("web_app_eyebrow"), webAppLabel: t("web_app_label"),
      }}
      screens={screens}
      features={features}
    />
  );
}

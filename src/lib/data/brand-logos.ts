import { refHandle, str } from "@/lib/theme/settings";
import { getTemplate } from "@/lib/theme/store";

/** Brand logos set on the home "Shop by brand" strip, by collection handle (image refs, e.g. shopify://shop_images/x.png). */
export async function getBrandLogos(): Promise<Record<string, string>> {
  const t = await getTemplate("index").catch(() => null);
  const out: Record<string, string> = {};
  for (const sec of Object.values(t?.sections ?? {})) {
    if (sec.type !== "brand-strip") continue;
    for (const b of Object.values(sec.blocks ?? {})) {
      const handle = refHandle(str(b.settings, "collection"));
      const logo = str(b.settings, "logo");
      if (handle && logo && !out[handle]) out[handle] = logo;
    }
  }
  return out;
}

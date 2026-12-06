import "server-only";
import { getGroupSection } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";

/** Digits-only WhatsApp number: the admin value if set, else the footer's WhatsApp link. */
export async function getWhatsappNumber(adminValue?: string): Promise<string> {
  const own = (adminValue ?? "").replace(/\D/g, "");
  if (own.length >= 8) return own;
  const footer = await getGroupSection("footer-group", "footer").catch(() => null);
  const url = footer ? str(footer.settings, "whatsapp_url") : "";
  const m = url.match(/(?:wa\.me\/|phone=)(\d{8,15})/);
  return m ? m[1] : "";
}

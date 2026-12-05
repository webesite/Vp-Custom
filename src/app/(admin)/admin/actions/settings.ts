"use server";
import { sql } from "@/lib/db";
import { runAdminAction, safeBack, fstr } from "@/lib/admin/action";
import { audit } from "@/lib/admin/common";
import { purge, type PurgeScope } from "@/lib/admin/purge";

const SCOPES = ["all", "theme", "products", "collections", "metaobjects", "menus", "pages", "blogs", "shop", "redirects"] as const;

export async function syncAction(fd: FormData): Promise<void> {
  await runAdminAction(safeBack(fd.get("back"), "/admin/settings"), async () => {
    const s = String(fd.get("scope") ?? "all") as (typeof SCOPES)[number];
    if (!SCOPES.includes(s)) throw new Error("Unknown scope");
    const map: Record<(typeof SCOPES)[number], PurgeScope> = {
      all: { kind: "all" }, theme: { kind: "theme" }, products: { kind: "product" }, collections: { kind: "collection" },
      metaobjects: { kind: "metaobject" }, menus: { kind: "menu" }, pages: { kind: "page" }, blogs: { kind: "blog" }, shop: { kind: "shop" }, redirects: { kind: "redirect" },
    };
    const tags = purge(map[s]);
    return `Cache cleared: ${tags.join(", ")}. Pages rebuild on the next visit.`;
  });
}

const num = (fd: FormData, k: string) => {
  const v = fstr(fd, k).trim();
  if (!v) return 0;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid number for ${k}`);
  return Math.round(n * 100) / 100;
};

async function put(key: string, value: unknown) {
  await sql("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()", [key, JSON.stringify(value)]);
}

export async function saveStoreSettingsAction(fd: FormData): Promise<void> {
  await runAdminAction("/admin/settings", async () => {
    const name = fstr(fd, "name").trim();
    if (!name) throw new Error("Store name is required.");
    const money = fstr(fd, "money").trim();
    const moneyWithCurrency = fstr(fd, "moneyWithCurrency").trim();
    if (!money.includes("{{") || !moneyWithCurrency.includes("{{")) throw new Error("Money formats must contain {{amount}}.");
    const currency = fstr(fd, "currency").trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Currency must be a 3-letter code (e.g. AED).");
    await put("shop", {
      name, homeTitle: fstr(fd, "homeTitle").trim(), description: fstr(fd, "description").trim(), currency,
      email: fstr(fd, "email").trim(), phone: fstr(fd, "phone").trim(),
    });
    await put("money_formats", { money, moneyWithCurrency });
    await put("checkout", { shippingFee: num(fd, "shippingFee"), freeShippingOver: num(fd, "freeShippingOver"), minOrder: num(fd, "minOrder") });
    await audit("settings.update", "settings", "store");
    purge({ kind: "shop" });
    return "Store settings saved.";
  });
}

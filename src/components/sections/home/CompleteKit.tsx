import Link from "next/link";
import type { SectionProps } from "../index";
import { bool, num, refHandle, str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { getCollectionProducts, getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { ShopSectionHeader } from "./shop/ProductCardMini";
import { isAddon, isKit, matchAddon } from "./complete-kit-match";

type Pair = { kit: CardProduct; addon: CardProduct; note: string };

/** "Complete your kit": a pod kit next to the pods or coils that fit it, added to the cart together. Hidden until real pairs exist. */
export default async function CompleteKit({ section }: SectionProps) {
  const s = section.settings;
  const max = Math.min(6, Math.max(1, num(s, "pairs_limit", 3)));
  const blocks = orderedBlocks(section).filter((b) => b.type === "pair");
  const picked = blocks.map((b) => ({ kit: refHandle(str(b.settings, "kit")), addon: refHandle(str(b.settings, "addon")), note: str(b.settings, "note") })).filter((p) => p.kit && p.addon);

  const [fmt, byHandle, all] = await Promise.all([
    getMoneyFormats(),
    getProductsByHandles([...new Set(picked.flatMap((p) => [p.kit, p.addon]))]),
    bool(s, "auto_match", true) ? getCollectionProducts("all", 250) : Promise.resolve({ collection: null, products: [] as CardProduct[] }),
  ]);
  const money = (n: number) => formatMoney(n, fmt.money);
  const find = new Map(byHandle.map((p) => [p.handle, p]));

  const pairs: Pair[] = [];
  const used = new Set<string>();
  for (const p of picked) {
    const kit = find.get(p.kit), addon = find.get(p.addon);
    if (kit && addon && kit.variant?.available && addon.variant?.available && !used.has(kit.handle)) {
      pairs.push({ kit, addon, note: p.note });
      used.add(kit.handle);
    }
  }
  const addons = all.products.filter(isAddon);
  if (addons.length) {
    for (const kit of all.products.filter((p) => isKit(p) && p.variant?.available && !used.has(p.handle))) {
      if (pairs.length >= max) break;
      const addon = matchAddon(kit, addons);
      if (addon) {
        pairs.push({ kit, addon, note: "" });
        used.add(kit.handle);
      }
    }
  }
  if (!pairs.length) return null;

  const fits = str(s, "fits_label", "Fits the {kit}");
  const addLabel = str(s, "add_both_label", "Add both to cart");
  const Item = ({ p }: { p: CardProduct }) => (
    <Link href={p.url} className="vp-ck__item">
      <span className="vp-ck__img">{p.image ? <ShopImage src={p.image.url} width={300} alt={p.image.alt || p.title} sizes="140px" /> : null}</span>
      <span className="vp-ck__name">{p.title}</span>
      <span className="vp-ck__price">{money(p.price)}</span>
    </Link>
  );

  return (
    <section className="vp-shop vp-ck">
      <div className="vp-shop__inner">
        <ShopSectionHeader eyebrow={str(s, "eyebrow")} heading={str(s, "heading")} subheading={str(s, "subheading")} />
        <ul className="vp-ck__list">
          {pairs.slice(0, max).map(({ kit, addon, note }) => (
            <li key={kit.handle} className="vp-ck__pair">
              <div className="vp-ck__row">
                <Item p={kit} />
                <span className="vp-ck__plus" aria-hidden="true">+</span>
                <Item p={addon} />
              </div>
              <p className="vp-ck__fits">{note || fits.replace("{kit}", kit.title.replace(/\s*pod kit$/i, ""))}</p>
              <div className="vp-ck__foot">
                <span className="vp-ck__total">
                  {str(s, "total_label", "Together")} <b>{money(kit.price + addon.price)}</b>
                </span>
                <AddToCartButton
                  lines={[{ merchandiseId: kit.variant!.id, quantity: 1 }, { merchandiseId: addon.variant!.id, quantity: 1 }]}
                  ariaLabel={`Add ${kit.title} and ${addon.title} to cart`}
                  className="vp-ck__btn"
                >
                  {addLabel}
                </AddToCartButton>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

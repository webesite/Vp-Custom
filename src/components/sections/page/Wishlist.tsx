import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { WishlistPage } from "./WishlistPage";

/** sections/wishlist.liquid */
export default function Wishlist({ section }: SectionProps) {
  const s = section.settings;
  return (
    <section className="pt-32 pb-20 bg-zinc-50 text-zinc-900" data-wishlist-page data-add-to-cart-label={str(s, "add_to_cart_label")}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-10 text-center md:text-left">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">{str(s, "eyebrow")}</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-2 text-zinc-950">{str(s, "heading")}</h1>
        </div>
        <WishlistPage
          labels={{
            eyebrow: str(s, "eyebrow"),
            heading: str(s, "heading"),
            loading: str(s, "loading_label"),
            emptyHeading: str(s, "empty_heading"),
            emptyMessage: str(s, "empty_message"),
            continueShopping: str(s, "continue_shopping_label"),
            addToCart: str(s, "add_to_cart_label") || "Add to Cart",
          }}
        />
      </div>
    </section>
  );
}

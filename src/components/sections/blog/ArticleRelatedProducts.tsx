import type { SectionProps } from "../index";
import { str, num } from "@/lib/theme/settings";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ProductCard, fromCardProduct } from "@/components/product/ProductCard";
import { getProductsByHandles } from "@/lib/data/products";

/** Tailwind needs the literal class names. */
const LG_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

/** sections/article-related-products.liquid — article.metafields.custom.blog_related_product; renders nothing when empty. */
export default async function ArticleRelatedProducts({ section, ctx }: SectionProps) {
  const s = section.settings;
  const handles = ctx?.article?.relatedProductHandles ?? [];
  if (!handles.length) return null;
  const products = await getProductsByHandles(handles);
  if (!products.length) return null;
  const fmt = await getMoneyFormats();
  return (
    <section className="pb-16 sm:pb-24 bg-zinc-50 text-zinc-900 text-left">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="pt-12 border-t border-zinc-200">
          {str(s, "heading") && <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950 font-outfit">{str(s, "heading")}</h2>}
          {str(s, "subheading") && <p className="mt-2 text-sm sm:text-base leading-relaxed text-zinc-500 max-w-xl">{str(s, "subheading")}</p>}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${LG_COLS[num(s, "columns_desktop", 4)] ?? "lg:grid-cols-4"} gap-6 mt-8`}>
            {products.map((rec, i) => (
              <ProductCard key={rec.id} p={fromCardProduct(rec)} money={(n) => formatMoney(n, fmt.money)} index={i} addLabel={str(s, "buy_label") || "Add to Cart"} sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 25vw" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

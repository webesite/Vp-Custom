import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import type { TemplateJson } from "@/lib/theme/types";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getProduct } from "@/lib/data/product";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { productJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ handle: string }> };

/** Rendered on first visit, then served from the cache (ISR) until an admin save purges its data tags. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return {};
  return {
    title: { absolute: product.seo.title || product.title },
    description: product.seo.description || product.description.slice(0, 160) || undefined,
    alternates: { canonical: `/products/${product.handle}` },
  };
}

/** Fixed product page order: buy box, specifications, description, reviews, you may also like (plus the floating chat button). */
const PRODUCT_ORDER = ["juul1-product-main", "juul1-product-specs", "juul1-product-description", "juul1-product-reviews", "juul1-product-recommendations", "floating-socials"];
function productLayout(t: TemplateJson | null): TemplateJson | null {
  if (!t) return t;
  const sections: TemplateJson["sections"] = {};
  const order: string[] = [];
  for (const type of PRODUCT_ORDER) {
    const id = t.order.find((k) => t.sections[k]?.type === type) ?? Object.keys(t.sections).find((k) => t.sections[k]?.type === type);
    if (id) {
      // specifications always show (the section hides itself when a product has no specs)
      sections[id] = type === "juul1-product-specs" ? { ...t.sections[id], disabled: false } : t.sections[id];
      if (type === "juul1-product-specs" || !sections[id].disabled) order.push(id);
    } else if (type === "juul1-product-specs") {
      sections.tech_specs = { type, settings: {} };
      order.push("tech_specs");
    }
  }
  return { ...t, sections, order };
}

/** templates/product(.suffix).json */
export default async function ProductRoute({ params }: Props) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return redirectOrNotFound(`/products/${handle}`);
  const { name, template } = await getResourceTemplate("product", product.templateSuffix);
  return (
    <>
      <JsonLd data={await productJsonLd(product)} />
      <PageTransition key={`product-${handle}`}>
        <SectionRenderer sections={await resolveSections(productLayout(template))} template={name} ctx={{ product, path: `/products/${product.handle}` }} />
      </PageTransition>
    </>
  );
}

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

/** Ensure product specs section exists while respecting Admin-configured section order and additions. */
function productLayout(t: TemplateJson | null): TemplateJson | null {
  if (!t) return t;
  const sections = { ...t.sections };
  const order = [...t.order];
  const hasSpecs = order.some((k) => sections[k]?.type === "juul1-product-specs");
  if (!hasSpecs) {
    sections.tech_specs = { type: "juul1-product-specs", settings: {} };
    const mainIdx = order.findIndex((k) => sections[k]?.type === "juul1-product-main");
    order.splice(mainIdx >= 0 ? mainIdx + 1 : 0, 0, "tech_specs");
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

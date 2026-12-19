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

/** Ensure Specifications exists and sits directly before Description (it can still be switched off in the theme editor). */
function productLayout(t: TemplateJson | null): TemplateJson | null {
  if (!t) return t;
  const sections = { ...t.sections };
  const order = [...t.order];
  const existingKey =
    order.find((k) => sections[k]?.type === "juul1-product-specs") ??
    Object.keys(sections).find((k) => sections[k]?.type === "juul1-product-specs");
  const specsId = existingKey ?? "tech_specs";
  // added when missing; an existing one keeps its on/off switch from the theme editor
  if (!existingKey) sections[specsId] = { type: "juul1-product-specs", settings: {} };

  const descId = order.find((k) => sections[k]?.type === "juul1-product-description");
  const specsIdx = order.indexOf(specsId);
  const descIdx = descId ? order.indexOf(descId) : -1;

  if (specsIdx === -1 || (descIdx >= 0 && specsIdx > descIdx)) {
    if (specsIdx >= 0) order.splice(specsIdx, 1);
    const nextDescIdx = descId ? order.indexOf(descId) : -1;
    if (nextDescIdx >= 0) {
      order.splice(nextDescIdx, 0, specsId);
    } else {
      const featuresIdx = order.findIndex((k) => sections[k]?.type === "juul1-product-features");
      const mainIdx = order.findIndex((k) => sections[k]?.type === "juul1-product-main");
      const anchor = featuresIdx >= 0 ? featuresIdx : mainIdx;
      order.splice(anchor >= 0 ? anchor + 1 : 0, 0, specsId);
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

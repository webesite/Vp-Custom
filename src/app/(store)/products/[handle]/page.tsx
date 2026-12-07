import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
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
        <SectionRenderer sections={await resolveSections(template)} template={name} ctx={{ product, path: `/products/${product.handle}` }} />
      </PageTransition>
    </>
  );
}

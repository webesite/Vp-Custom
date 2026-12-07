import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getCollection } from "@/lib/data/collection";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { collectionJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ handle: string }> };

/**
 * Rendered on first visit, then served from the cache (ISR) until an admin save purges its data tags.
 * Products are paged in the browser, so the page never reads ?page= (that would force a fresh render per click).
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) return {};
  return {
    title: { absolute: collection.seo.title || collection.title },
    description: collection.seo.description || collection.description || undefined,
    alternates: { canonical: `/collections/${collection.handle}` },
  };
}

/** templates/collection(.suffix).json */
export default async function CollectionRoute({ params }: Props) {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) return redirectOrNotFound(`/collections/${handle}`);
  const { name, template } = await getResourceTemplate("collection", collection.templateSuffix);
  return (
    <>
    <JsonLd data={await collectionJsonLd(collection)} />
    <PageTransition key={`collection-${handle}`}>
      <SectionRenderer
        sections={await resolveSections(template)}
        template={name}
        ctx={{ collection, page: 1, path: `/collections/${collection.handle}` }}
      />
    </PageTransition>
    </>
  );
}

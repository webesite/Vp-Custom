import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getCollection } from "@/lib/data/collection";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { collectionJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { handle } = await params;
  const { page } = await searchParams;
  const collection = await getCollection(handle);
  if (!collection) return {};
  const base = collection.seo.title || collection.title;
  const n = Number(page) || 1;
  // snippets/meta-tags.liquid: page_title + " – Page n" (the shop-name suffix is commented out in the theme)
  const title = `${base}${n > 1 ? ` – Page ${n}` : ""}`;
  return {
    title: { absolute: title },
    description: collection.seo.description || collection.description || undefined,
    alternates: { canonical: `/collections/${collection.handle}${n > 1 ? `?page=${n}` : ""}` },
  };
}

/** templates/collection(.suffix).json */
export default async function CollectionRoute({ params, searchParams }: Props) {
  const { handle } = await params;
  const { page } = await searchParams;
  const collection = await getCollection(handle);
  if (!collection) return redirectOrNotFound(`/collections/${handle}`);
  const { name, template } = await getResourceTemplate("collection", collection.templateSuffix);
  return (
    <>
    <JsonLd data={await collectionJsonLd(collection)} />
    <SectionRenderer
      sections={await resolveSections(template)}
      template={name}
      ctx={{ collection, page: Number(page) || 1, path: `/collections/${collection.handle}` }}
    />
    </>
  );
}

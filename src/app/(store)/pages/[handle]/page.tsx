import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getPage, stripHtml } from "@/lib/data/content";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ handle: string }> };

/** Rendered on first visit, then served from the cache (ISR) until an admin save purges its data tags. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const page = await getPage(handle);
  if (!page) return {};
  return {
    title: { absolute: page.seo.title || page.title },
    description: page.seo.description || stripHtml(page.bodyHtml).replace(/\s+/g, " ").trim().slice(0, 160) || undefined,
    alternates: { canonical: `/pages/${page.handle}` },
  };
}

/** templates/page(.suffix).json */
export default async function PageRoute({ params }: Props) {
  const { handle } = await params;
  const page = await getPage(handle);
  if (!page) return redirectOrNotFound(`/pages/${handle}`);
  const { name, template } = await getResourceTemplate("page", page.templateSuffix);
  return (
    <>
      <JsonLd data={await pageJsonLd(page)} />
      <PageTransition key={`page-${handle}`}>
        <SectionRenderer sections={await resolveSections(template)} template={name} ctx={{ storePage: page, path: `/pages/${page.handle}` }} />
      </PageTransition>
    </>
  );
}

import type { Metadata } from "next";
import { getTemplate, resolveSections } from "@/lib/theme/store";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { getShop } from "@/lib/data/shop";
import { JsonLd } from "@/components/seo/JsonLd";
import { homeJsonLd } from "@/lib/seo/jsonld";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getShop();
  return { title: { absolute: shop.homeTitle || shop.name }, description: shop.description || shop.name, alternates: { canonical: "/" } };
}

/** templates/index.json — respects the Admin-configured section order. */
export default async function HomePage() {
  const template = await getTemplate("index");
  return (
    <>
      <JsonLd data={await homeJsonLd()} />
      <PageTransition key="home">
        <SectionRenderer sections={await resolveSections(template)} template="index" />
      </PageTransition>
    </>
  );
}

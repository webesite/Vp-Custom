import type { Metadata } from "next";
import { getTemplate, resolveSections } from "@/lib/theme/store";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { getShop } from "@/lib/data/shop";
import { JsonLd } from "@/components/seo/JsonLd";
import { homeJsonLd } from "@/lib/seo/jsonld";
import type { TemplateJson } from "@/lib/theme/types";

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getShop();
  return { title: { absolute: shop.homeTitle || shop.name }, description: shop.description || shop.name, alternates: { canonical: "/" } };
}

/** The trust bar (free delivery, authentic, fast shipping, 21+) sits just above the guide content. */
function homeLayout(template: TemplateJson | null): TemplateJson | null {
  const order = template?.order;
  if (!template || !order || !order.includes("trust_bar") || !order.includes("page_content")) return template;
  const rest = order.filter((id) => id !== "trust_bar");
  rest.splice(rest.indexOf("page_content"), 0, "trust_bar");
  return { ...template, order: rest };
}

/** templates/index.json */
export default async function HomePage() {
  const template = await getTemplate("index");
  return (
    <>
      <JsonLd data={await homeJsonLd()} />
      <PageTransition key="home">
        <SectionRenderer sections={await resolveSections(homeLayout(template))} template="index" />
      </PageTransition>
    </>
  );
}

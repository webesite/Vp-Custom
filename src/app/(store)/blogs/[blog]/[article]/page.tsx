import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getArticle, getBlog, stripHtml } from "@/lib/data/content";
import { imageUrl } from "@/lib/theme/settings";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ blog: string; article: string }> };

/** Rendered on first visit, then served from the cache (ISR) until an admin save purges its data tags. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { blog: b, article: h } = await params;
  const article = await getArticle(b, h);
  if (!article) return {};
  const description = article.seo.description || stripHtml(article.excerptHtml || article.bodyHtml).replace(/\s+/g, " ").trim().slice(0, 160) || undefined;
  return {
    title: { absolute: article.seo.title || article.title },
    description,
    alternates: { canonical: article.url },
    openGraph: {
      type: "article",
      title: article.seo.title || article.title,
      description,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      images: article.image ? [{ url: imageUrl(article.image.url, 1200), alt: article.image.alt }] : undefined,
    },
  };
}

/** templates/article.json */
export default async function ArticleRoute({ params }: Props) {
  const { blog: b, article: h } = await params;
  const [blog, article] = await Promise.all([getBlog(b), getArticle(b, h)]);
  if (!blog || !article) return redirectOrNotFound(`/blogs/${b}/${h}`);
  const { name, template } = await getResourceTemplate("article", null);
  return (
    <>
      <JsonLd data={await articleJsonLd(blog, article)} />
      <PageTransition key={`article-${b}-${h}`}>
        <SectionRenderer sections={await resolveSections(template)} template={name} ctx={{ blog, article, path: article.url }} />
      </PageTransition>
    </>
  );
}

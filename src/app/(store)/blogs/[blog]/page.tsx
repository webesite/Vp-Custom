import type { Metadata } from "next";
import { redirectOrNotFound } from "@/lib/data/redirects";
import { resolveSections } from "@/lib/theme/store";
import { getResourceTemplate } from "@/lib/theme/assignments";
import { getBlog } from "@/lib/data/content";
import { getBlogArticlesPage } from "@/lib/data/blog";
import { notFound } from "next/navigation";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { PageTransition } from "@/components/layout/PageTransition";
import { JsonLd } from "@/components/seo/JsonLd";
import { blogJsonLd } from "@/lib/seo/jsonld";

type Props = { params: Promise<{ blog: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { blog: handle } = await params;
  const { page } = await searchParams;
  const blog = await getBlog(handle);
  if (!blog) return {};
  const n = Number(page) || 1;
  return {
    title: { absolute: `${blog.seo.title || blog.title}${n > 1 ? ` – Page ${n}` : ""}` },
    description: blog.seo.description || undefined,
    alternates: { canonical: `/blogs/${blog.handle}${n > 1 ? `?page=${n}` : ""}` },
  };
}

/** templates/blog.json */
export default async function BlogRoute({ params, searchParams }: Props) {
  const { blog: handle } = await params;
  const { page } = await searchParams;
  const blog = await getBlog(handle);
  if (!blog) return redirectOrNotFound(`/blogs/${handle}`);
  // a blog whose articles are all drafted is hidden too
  if (!(await getBlogArticlesPage(blog.handle, 1))?.articles.length) notFound();
  const { name, template } = await getResourceTemplate("blog", null);
  return (
    <>
      <JsonLd data={await blogJsonLd(blog)} />
      <PageTransition key={`blog-${handle}-${page ?? 1}`}>
        <SectionRenderer sections={await resolveSections(template)} template={name} ctx={{ blog, page: Math.max(1, Number(page) || 1), path: blog.url }} />
      </PageTransition>
    </>
  );
}

import Link from "next/link";
import type { SectionProps } from "../index";
import { bool, imageUrl, linkUrl, list, num, str } from "@/lib/theme/settings";
import { formatArticleDate, getArticlesByRefs, getBlogArticlesPage, getFirstBlogHandle } from "@/lib/data/blog";
import { getSiteSettings } from "@/lib/data/site-config";
import type { BlogCardData } from "./BlogCard";
import { BlogSlider } from "./BlogSlider";

/** sections/blog-section.liquid */
export default async function BlogSection({ section }: SectionProps) {
  const s = section.settings;
  const site = await getSiteSettings().catch(() => null);
  const blogCategories = site?.blog?.categories ?? [];
  const auto = bool(s, "auto_articles");
  let cards: BlogCardData[] = [];
  let nextCursor: string | null = null;
  let blogHandle = "";
  let autoBlogUrl = "";
  try {
    if (auto) {
      blogHandle = str(s, "auto_blog") || "";
      let page = blogHandle ? await getBlogArticlesPage(blogHandle, num(s, "articles_per_load", 3)) : null;
      if (!page || !page.articles.length) {
        const first = await getFirstBlogHandle();
        if (first) {
          blogHandle = first;
          page = await getBlogArticlesPage(first, num(s, "articles_per_load", 3));
        }
      }
      if (page) {
        autoBlogUrl = page.blogUrl;
        nextCursor = page.nextCursor;
        cards = page.articles.map((a) => ({
          ...a,
          category: a.category || blogCategories[0] || "Article",
          date: formatArticleDate(a.publishedAt),
          readLabel: `${a.readMinutes} min read`,
        }));
      }
    } else {
      const arts = await getArticlesByRefs(list(s, "article_list"));
      cards = arts.map((a) => ({ ...a, date: formatArticleDate(a.publishedAt), readLabel: `${a.readMinutes} min read` }));
    }
  } catch (e) {
    console.warn("[blog-section]", (e as Error).message);
  }
  const viewAll = linkUrl(str(s, "blog_url")) || autoBlogUrl || "/";

  if (!cards.length) {
    // Static post_N fallback cards
    cards = [1, 2, 3].map((i) => {
      const img = str(s, `post_${i}_image`);
      return {
        url: linkUrl(str(s, `post_${i}_link`), viewAll),
        title: str(s, `post_${i}_title`),
        image: img ? { url: imageUrl(img), alt: "" } : str(s, `post_${i}_image_url`) ? { url: str(s, `post_${i}_image_url`), alt: "" } : null,
        date: str(s, `post_${i}_date`),
        readLabel: str(s, `post_${i}_read`),
        excerpt: str(s, `post_${i}_excerpt`),
        category: str(s, `post_${i}_category`),
      };
    });
  }

  const btn = "text-center text-xs uppercase tracking-widest font-black py-3 px-6 rounded-full border transition-all duration-350 cursor-pointer border-zinc-300 hover:border-brand hover:bg-brand hover:text-white whitespace-nowrap no-underline";
  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand/5 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand/5 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-10 sm:mb-16">
          <div className="space-y-3 text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-brand">{str(s, "eyebrow")}</span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
            <p className="text-sm font-light max-w-lg mx-auto md:mx-0 leading-relaxed text-zinc-500" dangerouslySetInnerHTML={{ __html: str(s, "subheading") }} />
          </div>
          <Link href={viewAll} className={`hidden md:flex shrink-0 ${btn}`}>{str(s, "view_all_label")}</Link>
        </div>
        <BlogSlider sectionId={section.id} initial={cards} blogHandle={auto ? blogHandle : ""} perLoad={num(s, "articles_per_load", 3)} nextCursor={auto ? nextCursor : null} />
        <Link href={viewAll} className={`mt-10 w-full md:hidden ${btn}`}>{str(s, "view_all_label")}</Link>
      </div>
    </section>
  );
}

import type { SectionProps } from "../index";
import { bool, linkUrl, list, str } from "@/lib/theme/settings";
import { formatArticleDate, getArticlesByRefs, getBlogArticlesPage, getFirstBlogHandle } from "@/lib/data/blog";
import { getSiteSettings } from "@/lib/data/site-config";
import type { BlogCardData } from "./BlogCard";
import { BlogCarousel } from "./BlogCarousel";

/** How many articles the 3D carousel cycles through. */
const CAROUSEL_COUNT = 12;

/** sections/blog-section.liquid: home blog as a 3D carousel. */
export default async function BlogSection({ section }: SectionProps) {
  const s = section.settings;
  const site = await getSiteSettings().catch(() => null);
  const blogCategories = site?.blog?.categories ?? [];
  const auto = bool(s, "auto_articles");
  let cards: BlogCardData[] = [];
  let blogHandle = "";
  let autoBlogUrl = "";
  try {
    if (auto) {
      blogHandle = str(s, "auto_blog") || "";
      let page = blogHandle ? await getBlogArticlesPage(blogHandle, CAROUSEL_COUNT) : null;
      if (!page || !page.articles.length) {
        const first = await getFirstBlogHandle();
        if (first) {
          blogHandle = first;
          page = await getBlogArticlesPage(first, CAROUSEL_COUNT);
        }
      }
      if (page) {
        autoBlogUrl = page.blogUrl;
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
  // the blog this section reads from wins over a typed link (which may point at the old domain)
  const viewAll = autoBlogUrl || linkUrl(str(s, "blog_url")) || "/";

  // only real, published articles: no placeholder cards
  const posts = cards.filter((c) => c.title);
  if (!posts.length) return null;

  return (
    <section className="vp-bc-sec">
      <BlogCarousel
        posts={posts}
        author={str(s, "author_label")}
        head={{
          eyebrow: str(s, "eyebrow"),
          heading: str(s, "heading"),
          sub: str(s, "subheading"),
          viewAllUrl: viewAll,
          viewAllLabel: str(s, "view_all_label"),
        }}
        labels={{
          featured: str(s, "featured_label") || "Featured article",
          recommended: str(s, "recommended_label") || "Recommended",
          read: str(s, "read_label") || "Read full guide",
          playing: str(s, "autoplay_on_label") || "Auto-rotating",
          paused: str(s, "autoplay_off_label") || "Paused",
          hint: str(s, "hint_label") || "Click a side card or use the arrows",
        }}
      />
    </section>
  );
}

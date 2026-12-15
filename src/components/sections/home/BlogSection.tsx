import type { SectionProps } from "../index";
import { bool, linkUrl, list, str } from "@/lib/theme/settings";
import { formatArticleDate, getArticlesByRefs, getBlogArticlesPage, getFirstBlogHandle } from "@/lib/data/blog";
import { getSiteSettings } from "@/lib/data/site-config";
import type { BlogCardData } from "./BlogCard";
import Link from "next/link";
import { imageUrl } from "@/lib/theme/settings";

/** How many articles the grid shows. */
const CAROUSEL_COUNT = 3;

const CAL = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>;
const CLOCK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>;
const ARROW = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** sections/blog-section.liquid: home blog as a simple 3-card grid. */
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

  const author = str(s, "author_label");
  const eyebrow = str(s, "eyebrow");
  const heading = str(s, "heading");
  const sub = str(s, "subheading");
  const viewAllLabel = str(s, "view_all_label") || "View all articles";

  return (
    <section className="vp-bg-sec">
      <div className="vp-bg">
        <header className="vp-bg__head">
          <div>
            {eyebrow && <span className="vp-bg__eyebrow">{eyebrow}</span>}
            {heading && <h2 className="vp-bg__title">{heading}</h2>}
            {sub && <p className="vp-bg__sub">{sub}</p>}
          </div>
          <Link href={viewAll} className="vp-bg__all">
            {viewAllLabel}
            {ARROW}
          </Link>
        </header>
        <div className="vp-bg__grid">
          {posts.slice(0, 3).map((p) => (
            <Link key={p.url} href={p.url} className="vp-bg__card">
              <div className="vp-bg__img">
                {p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(p.image.url, 800)} srcSet={`${imageUrl(p.image.url, 480)} 480w, ${imageUrl(p.image.url, 800)} 800w`} sizes="(min-width: 1024px) 33vw, 90vw" alt={p.image.alt || p.title} loading="lazy" />
                )}
                {p.category && <span className="vp-bg__tag">{p.category}</span>}
              </div>
              <div className="vp-bg__body">
                <p className="vp-bg__meta">
                  {p.date && <span>{CAL}{p.date}</span>}
                  {p.readLabel && <span>{CLOCK}{p.readLabel}</span>}
                </p>
                <h3>{p.title}</h3>
                {p.excerpt && <p className="vp-bg__excerpt">{p.excerpt}</p>}
                <div className="vp-bg__foot">
                  <span>{author || "Read article"}</span>
                  <i>{ARROW}</i>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

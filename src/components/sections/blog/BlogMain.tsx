import type { SectionProps } from "../index";
import { str, num, imageUrl } from "@/lib/theme/settings";
import { getBlogArticles, stripHtml } from "@/lib/data/content";
import { formatArticleDate } from "@/lib/data/blog";
import { truncateWords } from "@/lib/data/products";
import { defaultPaginationHtml } from "@/components/ui/DefaultPagination";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";

/** sections/blog.liquid */
export default async function BlogMain({ section, ctx }: SectionProps) {
  const s = section.settings;
  const blog = ctx?.blog;
  if (!blog) return null;
  const perPage = Math.max(1, num(s, "articles_per_page", 9));
  const current = ctx?.page ?? 1;
  const { articles, total } = await getBlogArticles(blog.id, current, perPage);
  const pages = Math.ceil(total / perPage);
  return (
    <section className="pt-32 pb-20 bg-zinc-50 text-zinc-900 text-left">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-12 text-center md:text-left">
          {str(s, "eyebrow") && <span className="text-xs font-bold uppercase tracking-widest text-brand">{str(s, "eyebrow")}</span>}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mt-2 text-zinc-950">{str(s, "heading") || blog.title}</h1>
          {str(s, "description") && <p className="text-sm sm:text-base mt-2 max-w-xl mx-auto md:mx-0 text-zinc-500">{str(s, "description")}</p>}
        </div>

        {articles.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((a) => (
                <a key={a.url} href={a.url} className="group flex flex-col rounded-3xl overflow-hidden border transition-all duration-500 hover:-translate-y-2 hover:shadow-xl bg-white border-zinc-200 hover:shadow-zinc-200/50 no-underline">
                  <div className="w-full overflow-hidden relative">
                    <div className="absolute inset-0 bg-black/10 z-10 group-hover:bg-transparent transition-colors duration-500"></div>
                    <div className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest backdrop-blur-md bg-white/90 text-zinc-900">
                      {a.tags[0] || str(s, "no_category_label")}
                    </div>
                    {a.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imageUrl(a.image.url, 800)}
                        srcSet={`${imageUrl(a.image.url, 352)} 352w, ${imageUrl(a.image.url, 800)} 800w`}
                        width={800}
                        height={a.image.width && a.image.height ? Math.round((800 * a.image.height) / a.image.width) : undefined}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        alt={a.title}
                      />
                    ) : (
                      <PlaceholderSvg className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-6 sm:p-8 flex flex-col flex-1">
                    <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest mb-4 text-zinc-500">
                      <span>{formatArticleDate(a.publishedAt)}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-300"></span>
                      <span className="flex items-center gap-1.5">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                        {a.readMinutes} {str(s, "read_time_label")}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-black leading-tight mb-3 transition-colors text-zinc-900 group-hover:text-success">{a.title}</h2>
                    <p className="text-sm font-light leading-relaxed mb-6 flex-1 line-clamp-3 text-zinc-600" dangerouslySetInnerHTML={{ __html: truncateWords(stripHtml(a.excerptOrContent), 24) }} />
                    <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase mt-auto transition-colors text-zinc-950 group-hover:text-success">
                      {str(s, "read_article_label")}
                      <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
                    </div>
                  </div>
                </a>
              ))}
            </div>
            {pages > 1 && (
              <nav
                className="jblog-pagination flex justify-center mt-14"
                role="navigation"
                aria-label="Pagination"
                dangerouslySetInnerHTML={{ __html: defaultPaginationHtml({ currentPage: current, pages }, blog.url) }}
              />
            )}
          </>
        ) : (
          <div className="text-center py-20 rounded-3xl border border-dashed bg-white border-zinc-200">
            <svg className="w-12 h-12 mx-auto mb-4 text-zinc-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" /></svg>
            <h3 className="text-lg font-bold mb-1 text-zinc-950">{str(s, "empty_heading")}</h3>
            <p className="text-xs text-zinc-500">{str(s, "empty_text")}</p>
          </div>
        )}
      </div>
    </section>
  );
}

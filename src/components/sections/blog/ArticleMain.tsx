import type { SectionProps } from "../index";
import { tidyHtml } from "@/lib/tidy-html";
import { ABOUT_URL, getAboutAuthorName } from "@/lib/data/about";
import { str, bool, imageUrl } from "@/lib/theme/settings";
import { getT } from "@/lib/theme/i18n";
import { env } from "@/core/config/env";
import { formatArticleDate } from "@/lib/data/blog";
import { stripHtml } from "@/lib/data/content";
import { resolveMetafields } from "@/lib/data/metafields";
import { getBlogAuthors } from "@/lib/data/site-config";
import { ReadingProgress, CopyLinkButton } from "./ArticleClient";

/** Liquid `url_encode` (Ruby CGI.escape) */
const urlEncode = (v: string) =>
  encodeURIComponent(v).replace(/[!'()~]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, "+").replace(/%2A/g, "*");

const SHARE_BTN =
  "w-10 h-10 rounded-full flex items-center justify-center bg-white border border-zinc-200 text-zinc-500 shadow-sm hover:bg-zinc-950 hover:border-zinc-950 hover:text-white hover:-translate-y-0.5 transition-all duration-300";

/** Liquid `handleize` */
const handleize = (s: string) => s.toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** snippets/jarticle-share.liquid */
function Share({ url, title, className, t }: { url: string; title: string; className: string; t: (k: string) => string }) {
  const u = urlEncode(url);
  const ti = urlEncode(title);
  return (
    <div className={`jarticle-share ${className}`}>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener" aria-label={t("blog.share_facebook")} className={SHARE_BTN}>
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
      </a>
      <a href={`https://twitter.com/intent/tweet?url=${u}&text=${ti}`} target="_blank" rel="noopener" aria-label={t("blog.share_x")} className={SHARE_BTN}>
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>
      </a>
      <a href={`mailto:?subject=${ti}&body=${u}`} aria-label={t("blog.share_email")} className={SHARE_BTN}>
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></svg>
      </a>
      <CopyLinkButton url={url} label={t("blog.copy_link")} copiedLabel={t("blog.link_copied")} className={SHARE_BTN} />
    </div>
  );
}

const MEDIA_WIDTHS = [600, 900, 1200, 1600];

/** sections/article.liquid (comments are off for this shop's blog, so that part is not rendered) */
export default async function ArticleMain({ section, ctx }: SectionProps) {
  const s = section.settings;
  const article = ctx?.article;
  const blog = ctx?.blog;
  if (!article || !blog) return null;
  const t = await getT();
  const [authors, mfMap, aboutAuthor] = await Promise.all([
    getBlogAuthors(),
    resolveMetafields("article", [article.id], ["vm.quick_answer"]),
    getAboutAuthorName().catch(() => null),
  ]);
  const quickAnswer = String(mfMap.get(article.id)?.["vm.quick_answer"] ?? "").trim();
  const authorName = article.author.trim();
  const authorSlug = handleize(authorName);
  const authorProfile = authorName
    ? authors.find((a) => a.name.trim().toLowerCase() === authorName.toLowerCase() || a.slug.trim().toLowerCase() === authorSlug)
    : undefined;
  const authorUrl = aboutAuthor && aboutAuthor.trim().toLowerCase() === authorName.toLowerCase() ? ABOUT_URL : "";
  const shareUrl = `${env.SITE_URL.replace(/\/$/, "")}${article.url}`;
  const authorInitial = authorName.slice(0, 1).toUpperCase();
  const img = article.image;
  return (
    <>
      {bool(s, "show_reading_progress") && <ReadingProgress />}
      <section className="jarticle relative bg-zinc-50 pt-32 sm:pt-36 pb-16 sm:pb-24 text-zinc-900 text-left">
        <div className="absolute inset-x-0 top-0 h-[600px] overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-[120px] opacity-[0.05]"
            style={{ background: "radial-gradient(circle, var(--color-brand) 0%, transparent 70%)" }}
          ></div>
        </div>

        <div className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8">
          {bool(s, "show_share_rail") && (
            <div className="pointer-events-none absolute inset-y-0 -left-20 hidden xl:block">
              <div className="pointer-events-auto sticky top-32">
                <Share url={shareUrl} title={article.title} className="flex flex-col items-center gap-3" t={t} />
              </div>
            </div>
          )}

          {bool(s, "show_breadcrumb") && (
            <nav className="flex items-center gap-1.5 mb-6 text-[10px] font-bold uppercase tracking-widest text-zinc-500" aria-label="Breadcrumb">
              <a href="/" className="shrink-0 hover:text-brand transition-colors no-underline">Home</a>
              <svg className="w-3 h-3 shrink-0 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              <a href={blog.url} className="shrink-0 hover:text-brand transition-colors no-underline">{blog.title}</a>
              <svg className="w-3 h-3 shrink-0 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              <span className="min-w-0 truncate text-zinc-800" aria-current="page">{article.title}</span>
            </nav>
          )}

          {img && (
            <figure className="jarticle-media relative w-full overflow-hidden rounded-3xl mb-10" style={{ ["--jarticle-media-ratio" as string]: str(s, "image_ratio") }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(img.url, 1600)}
                srcSet={MEDIA_WIDTHS.map((w) => `${imageUrl(img.url, w)} ${w}w`).join(", ")}
                sizes="(min-width: 768px) 768px, 100vw"
                width={1600}
                height={img.width && img.height ? Math.round((1600 * img.height) / img.width) : undefined}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover"
                alt={article.title}
              />
            </figure>
          )}

          <header className="mb-10 sm:mb-14 space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-balance text-zinc-950 font-outfit">{article.title}</h1>
            {article.excerptHtml.trim() && <p className="text-sm sm:text-base leading-relaxed text-zinc-500 max-w-xl" dangerouslySetInnerHTML={{ __html: stripHtml(article.excerptHtml) }} />}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-2">
              {article.author.trim() && (
                <>
                  {authorProfile?.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={authorProfile.photo} alt={authorProfile.name} className="w-10 h-10 rounded-full object-cover border border-zinc-200" />
                  ) : (
                    <span className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black text-white bg-zinc-950">{authorInitial}</span>
                  )}
                  <span className="flex flex-col text-left">
                    {authorUrl ? (
                      <a href={authorUrl} rel="author" className="text-sm font-bold text-zinc-950 no-underline hover:text-brand transition-colors">{authorProfile?.name || article.author}</a>
                    ) : (
                      <span className="text-sm font-bold text-zinc-950">{authorProfile?.name || article.author}</span>
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">{authorProfile?.role || t("blog.written_by")}</span>
                  </span>
                  <span className="hidden sm:block w-px h-8 bg-zinc-200"></span>
                </>
              )}
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                  {formatArticleDate(article.publishedAt)}
                </span>
                <span className="w-1 h-1 rounded-full bg-zinc-300"></span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                  {article.readMinutes} {str(s, "read_time_label")}
                </span>
              </div>
            </div>
          </header>

          {quickAnswer && (
            <div className="mb-8 rounded-2xl border border-brand/20 bg-brand/5 p-5 sm:p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1.5">Quick answer</p>
              <p className="text-sm sm:text-base leading-relaxed text-zinc-800">{quickAnswer}</p>
            </div>
          )}

          <div className="jarticle-content vp-prose text-sm sm:text-base leading-relaxed text-zinc-600" data-jarticle-body dangerouslySetInnerHTML={{ __html: tidyHtml(article.bodyHtml) }} />

          {authorProfile && (authorProfile.bio || authorProfile.expertise.length > 0) && (
            <div className="mt-10 flex flex-col sm:flex-row items-start gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
              {authorProfile.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={authorProfile.photo} alt={authorProfile.name} className="w-14 h-14 shrink-0 rounded-full object-cover border border-zinc-200" />
              ) : (
                <span className="w-14 h-14 shrink-0 rounded-full flex items-center justify-center text-lg font-black text-white bg-zinc-950">{authorInitial}</span>
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-base font-bold text-zinc-950">{authorProfile.name}</p>
                  {authorProfile.role && <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">{authorProfile.role}</p>}
                </div>
                {authorProfile.bio && <p className="text-sm leading-relaxed text-zinc-600">{authorProfile.bio}</p>}
                {authorProfile.expertise.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {authorProfile.expertise.map((exp) => (
                      <span key={exp} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">{exp}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mt-14 pt-8 border-t border-zinc-200">
            {article.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <a key={tag} href={`${blog.url}/tagged/${handleize(tag)}`} className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white transition-colors no-underline">{tag}</a>
                ))}
              </div>
            )}
            <div className="flex items-center gap-3 xl:hidden">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{str(s, "share_label")}</span>
              <Share url={shareUrl} title={article.title} className="flex items-center gap-2" t={t} />
            </div>
          </div>

          {/* As on the live site: "Previous" links the newer post, "Next" the older one. */}
          {bool(s, "show_adjacent_articles") && (article.older || article.newer) && (
            <nav className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-12" aria-label={t("blog.more_articles")}>
              {article.newer ? (
                <a href={article.newer.url} className="group flex flex-col gap-2 p-6 rounded-3xl border bg-white border-zinc-200 hover:border-zinc-950 hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-200/60 transition-all duration-300 no-underline">
                  <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    <svg className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
                    {t("blog.previous_article")}
                  </span>
                  <span className="text-sm font-bold leading-snug text-zinc-950">{article.newer.title}</span>
                </a>
              ) : (
                <span className="hidden sm:block"></span>
              )}
              {article.older && (
                <a href={article.older.url} className="group flex flex-col gap-2 p-6 rounded-3xl border bg-white border-zinc-200 hover:border-zinc-950 hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-200/60 transition-all duration-300 no-underline">
                  <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    {t("blog.next_article")}
                    <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                  </span>
                  <span className="text-sm font-bold leading-snug text-zinc-950">{article.older.title}</span>
                </a>
              )}
            </nav>
          )}
        </div>
      </section>
    </>
  );
}

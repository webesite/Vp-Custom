import type { SectionProps } from "../index";
import { tidyHtml } from "@/lib/tidy-html";
import { str, bool } from "@/lib/theme/settings";
import { getPageVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { HtmlSitemap } from "./HtmlSitemap";

/**
 * page.liquid's inline script (`j1StackPageTables`), done on the server: a table with a
 * `<thead>` gets `table--stacked` and each body cell a `data-label` from its column header.
 */
export function stackTables(html: string): string {
  return html.replace(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi, (whole, attrs: string, inner: string) => {
    if (/data-stack-ready/.test(attrs)) return whole;
    const head = /<thead\b[\s\S]*?<\/thead>/i.exec(inner);
    const labels = head ? [...head[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => m[1].replace(/<[^>]*>/g, "").trim()) : [];
    if (!labels.length) return `<table${attrs} data-stack-ready="true">${inner}</table>`;
    const cls = /\bclass="([^"]*)"/i.exec(attrs);
    const a = cls ? attrs.replace(cls[0], `class="${cls[1]} table--stacked"`) : `${attrs} class="table--stacked"`;
    const body = inner.replace(/<tbody\b[\s\S]*?<\/tbody>/gi, (tb) =>
      tb.replace(/<tr\b[\s\S]*?<\/tr>/gi, (tr) => {
        let i = 0;
        return tr.replace(/<td\b([^>]*)>/gi, (td, tdAttrs: string) => {
          const label = labels[i++];
          return label ? `<td${tdAttrs} data-label="${label.replace(/"/g, "&quot;")}">` : td;
        });
      }),
    );
    return `<table${a} data-stack-ready="true">${body}</table>`;
  });
}

/** sections/page.liquid */
export default async function PageMain({ section, ctx }: SectionProps) {
  const s = section.settings;
  const page = ctx?.storePage;
  if (!page) return null;
  const [vm, site] = await Promise.all([getPageVmMetafields(page.id), getSiteSettings()]);
  const vmTemplate =
    vm.template === "banner" || vm.template === "faq"
      ? vm.template
      : page.templateSuffix === "banner" || page.templateSuffix === "faq"
        ? page.templateSuffix
        : "text";
  const vmBanner = (vm.banner && typeof vm.banner === "object" ? vm.banner : {}) as {
    image?: string;
    heading?: string;
    text?: string;
    buttonText?: string;
    buttonLink?: string;
  };
  const vmFaqs = Array.isArray(vm.faqs)
    ? (vm.faqs as { q?: string; a?: string }[]).filter((f) => (f?.q || "").trim() !== "")
    : [];
  const subtitle = site.pages?.pageHeroSubtitles?.[page.handle] || str(s, "subtitle");
  const center = bool(s, "center_header");
  const TitleTag = (str(s, "title_tag") || "h1") as "h1";
  const isSitemap = page.handle === "sitemap" || page.handle === "html-sitemap" || page.templateSuffix === "sitemap" || page.templateSuffix === "html-sitemap";
  return (
    <section className="page-section relative overflow-hidden bg-zinc-50 pt-32 sm:pt-36 pb-16 sm:pb-24">
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-[120px] pointer-events-none opacity-[0.05]"
        style={{ background: "radial-gradient(circle, var(--color-brand) 0%, transparent 70%)" }}
        aria-hidden="true"
      ></div>
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
        <header className={`max-w-3xl ${center ? "mx-auto text-center" : ""} mb-10 sm:mb-14 space-y-4`}>
          {bool(s, "show_breadcrumb") && (
            <nav className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500 ${center ? "justify-center" : ""}`} aria-label="Breadcrumb">
              <a href="/" className="hover:text-brand transition-colors">Home</a>
              <svg className="w-3 h-3 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              <span className="text-zinc-800" aria-current="page">{page.title}</span>
            </nav>
          )}
          {str(s, "eyebrow") && (
            <div className={center ? "flex justify-center" : ""}>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black tracking-[0.2em] uppercase border bg-brand/10 text-brand border-brand/20">{str(s, "eyebrow")}</span>
            </div>
          )}
          <TitleTag className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-zinc-950 font-outfit">{page.title}</TitleTag>
          {subtitle && <p className={`text-sm sm:text-base leading-relaxed text-zinc-500 ${center ? "mx-auto" : ""} max-w-xl`}>{subtitle}</p>}
          <div className={`h-1 w-16 rounded-full bg-brand ${center ? "mx-auto" : ""}`}></div>
        </header>

        {vmTemplate === "banner" && (vmBanner.image || vmBanner.heading || vmBanner.text) && (
          <div className={`relative overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-950 text-white mb-8 ${str(s, "content_width")} ${center ? "mx-auto" : ""}`}>
            {vmBanner.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={vmBanner.image} alt={vmBanner.heading || page.title} className="absolute inset-0 h-full w-full object-cover opacity-45" />
            )}
            <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 max-w-2xl space-y-4">
              {vmBanner.heading && <h2 className="text-2xl sm:text-4xl font-black tracking-tight">{vmBanner.heading}</h2>}
              {vmBanner.text && <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">{vmBanner.text}</p>}
              {vmBanner.buttonText && vmBanner.buttonLink && (
                <a href={vmBanner.buttonLink} className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-xs font-black uppercase tracking-widest text-white hover:opacity-95 transition-opacity">
                  {vmBanner.buttonText}
                </a>
              )}
            </div>
          </div>
        )}

        {isSitemap ? (
          <HtmlSitemap pageHtml={page.bodyHtml} />
        ) : (
          <div
            className={`page-content vp-prose ${str(s, "content_width")} ${center ? "mx-auto" : ""} bg-white border border-zinc-200 rounded-3xl shadow-sm px-6 py-8 sm:px-10 sm:py-12 text-sm leading-relaxed text-zinc-600`}
            dangerouslySetInnerHTML={{ __html: stackTables(tidyHtml(page.bodyHtml)) }}
          />
        )}

        {vmTemplate === "faq" && vmFaqs.length > 0 && (
          <div className={`mt-8 space-y-3 ${str(s, "content_width")} ${center ? "mx-auto" : ""}`}>
            {vmFaqs.map((f, idx) => (
              <details key={idx} className="group rounded-2xl border border-zinc-200 bg-white px-6 py-4 shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm sm:text-base font-bold text-zinc-900 [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <span className="text-zinc-400 transition-transform group-open:rotate-180">▾</span>
                </summary>
                {f.a && <p className="mt-3 text-sm leading-relaxed text-zinc-600 whitespace-pre-line">{f.a}</p>}
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

import type { SectionProps } from "../index";
import { tidyHtml } from "@/lib/tidy-html";
import { str } from "@/lib/theme/settings";
import { ShopImage } from "@/components/ui/ShopImage";

/** Wrap every table so wide tables scroll sideways on phones instead of breaking the page. */
const wrapTables = (html: string) =>
  html.replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="vp-doc__table">${t}</div>`);

const plain = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const slug = (t: string) => t.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";

/** Split the article at each <h2>: the intro, then one numbered part per heading (with an id for the contents list). */
function splitParts(html: string) {
  const H2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  const marks = [...html.matchAll(H2)];
  if (marks.length < 3) return null;
  const used = new Set<string>();
  const parts = marks.map((m, i) => {
    const title = plain(m[1]);
    let id = slug(title);
    while (used.has(id)) id += "-2";
    used.add(id);
    const end = i + 1 < marks.length ? marks[i + 1].index! : html.length;
    return { id, title, body: html.slice(m.index! + m[0].length, end) };
  });
  return { intro: html.slice(0, marks[0].index), parts };
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * "Page content": a clean, document-style article written in HTML (headings, text, lists,
 * tables, images). On product and collection pages it shows that product's or collection's own
 * content (Admin → product / collection → Page content); elsewhere the HTML set on the section.
 * Renders nothing when there is no content.
 */
export default function RichContent({ section, ctx }: SectionProps) {
  const s = section.settings;
  const own = ctx?.product
    ? text(ctx.product.metafields["vape.content_html"])
    : ctx?.collection
      ? text(ctx.collection.metafields["vm.content_html"])
      : null;
  const html = own ?? str(s, "html").trim();
  if (!html) return null;

  const eyebrow = str(s, "eyebrow");
  const heading = str(s, "heading");
  const image = str(s, "image");
  const side = str(s, "image_side") || "top";
  const wide = str(s, "width") === "wide";
  const soft = str(s, "background") === "soft";
  const split = str(s, "toc") === "on" ? splitParts(html) : null;
  const tocLabel = str(s, "toc_label") || "On this page";
  const tocList = split ? (
    <ol>
      {split.parts.map((p, i) => (
        <li key={p.id}>
          <a href={`#${p.id}`}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            {p.title}
          </a>
        </li>
      ))}
    </ol>
  ) : null;

  return (
    <section className={`vp-doc-sec${soft ? " vp-doc-sec--soft" : ""}`}>
      <div className={`vp-doc-wrap${wide ? " vp-doc-wrap--wide" : ""}`}>
        {(eyebrow || heading) && (
          <header className="vp-doc-head">
            {eyebrow && <span className="vp-doc-eyebrow">{eyebrow}</span>}
            {heading && <h2 className="vp-doc-title">{heading}</h2>}
          </header>
        )}
        <div className={`vp-doc-body${image && side !== "top" ? ` vp-doc-body--${side}` : ""}`}>
          {image && (
            <figure className="vp-doc-figure">
              <ShopImage src={image} width={1400} alt={str(s, "image_alt") || heading} sizes="(min-width: 1024px) 50vw, 100vw" />
            </figure>
          )}
          {split ? (
            <div className="vp-doc-layout">
              <nav className="vp-doc-toc" aria-label={tocLabel}>
                <details>
                  <summary>{tocLabel}</summary>
                  {tocList}
                </details>
                <div className="vp-doc-toc__desk">
                  <p className="vp-doc-toc__title">{tocLabel}</p>
                  {tocList}
                </div>
              </nav>
              <article className="vp-doc vp-doc--parts vp-prose">
                {split.intro.trim() && <div className="vp-doc__lead" dangerouslySetInnerHTML={{ __html: wrapTables(tidyHtml(split.intro)) }} />}
                {split.parts.map((p, i) => (
                  <section key={p.id} id={p.id} className="vp-doc__part">
                    <h2>
                      <span className="vp-doc__num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                      {p.title}
                    </h2>
                    <div dangerouslySetInnerHTML={{ __html: wrapTables(tidyHtml(p.body, p.title)) }} />
                  </section>
                ))}
              </article>
            </div>
          ) : (
            <article className="vp-doc vp-prose" dangerouslySetInnerHTML={{ __html: wrapTables(tidyHtml(html)) }} />
          )}
        </div>
      </div>
    </section>
  );
}

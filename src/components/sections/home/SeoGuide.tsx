import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";
import { SeoGuideFold } from "./SeoGuideFold";

const slug = (s: string, i: number) =>
  `guide-${i + 1}-${s
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48)}`;

/** "a | b | c" lines → cells. */
const rows = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split("|").map((c) => c.trim()));

/**
 * Long-form SEO guide for the home page: intro, a table of contents, numbered chapters,
 * highlight cards and comparison tables. Everything is in the HTML (crawlable); long guides
 * fold behind a "Read the full guide" button. Edit in Admin → Content → Home page sections.
 */
export default function SeoGuide({ section }: SectionProps) {
  const s = section.settings;
  const blocks = orderedBlocks(section);
  let chapter = 0;
  const toc = blocks
    .filter((b) => b.type === "chapter" && str(b.settings, "heading"))
    .map((b, i) => ({ id: slug(str(b.settings, "heading"), i), title: str(b.settings, "heading") }));

  const body = (
    <>
      {blocks.map((b) => {
        const bs = b.settings;
        if (b.type === "chapter") {
          const heading = str(bs, "heading");
          if (!heading) return null;
          const n = chapter++;
          return (
            <article key={b.id} id={toc[n]?.id} className="vp-seo__chapter">
              <h2 className="vp-seo__h2">
                <span className="vp-seo__num" aria-hidden="true">
                  {String(n + 1).padStart(2, "0")}
                </span>
                {heading}
              </h2>
              <div className="vp-seo__rte" dangerouslySetInnerHTML={{ __html: str(bs, "content") }} />
              {str(bs, "callout") && (
                <p className="vp-seo__callout">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 18h6" />
                    <path d="M10 22h4" />
                    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
                  </svg>
                  <span>{str(bs, "callout")}</span>
                </p>
              )}
            </article>
          );
        }
        if (b.type === "highlights") {
          const items = [1, 2, 3, 4]
            .map((i) => ({ value: str(bs, `item_${i}_value`), label: str(bs, `item_${i}_label`) }))
            .filter((x) => x.value || x.label);
          if (!items.length) return null;
          return (
            <ul key={b.id} className="vp-seo__stats">
              {items.map((x, i) => (
                <li key={i}>
                  <strong>{x.value}</strong>
                  <span>{x.label}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (b.type === "table") {
          const head = str(bs, "columns").split("|").map((c) => c.trim()).filter(Boolean);
          const body = rows(str(bs, "rows"));
          if (!body.length) return null;
          return (
            <figure key={b.id} className="vp-seo__table">
              {str(bs, "heading") && <figcaption>{str(bs, "heading")}</figcaption>}
              <div className="vp-seo__table-wrap">
                <table>
                  {head.length > 0 && (
                    <thead>
                      <tr>
                        {head.map((h, i) => (
                          <th key={i} scope="col">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {body.map((r, i) => (
                      <tr key={i}>
                        {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </figure>
          );
        }
        return null;
      })}
    </>
  );

  return (
    <section className="vp-seo" aria-labelledby={`${section.id}-title`}>
      <div className="vp-seo__inner">
        <header className="vp-seo__head">
          {str(s, "eyebrow") && <span className="vp-seo__eyebrow">{str(s, "eyebrow")}</span>}
          <h2 id={`${section.id}-title`} className="vp-seo__title">
            {str(s, "heading")}
          </h2>
          {str(s, "intro") && <div className="vp-seo__intro" dangerouslySetInnerHTML={{ __html: str(s, "intro") }} />}
        </header>

        <div className={`vp-seo__layout${toc.length > 1 ? "" : " vp-seo__layout--single"}`}>
          {toc.length > 1 && (
            <nav className="vp-seo__toc" aria-label={str(s, "toc_label") || "In this guide"}>
              <p className="vp-seo__toc-title">{str(s, "toc_label") || "In this guide"}</p>
              <ol>
                {toc.map((t, i) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {t.title}
                    </a>
                  </li>
                ))}
              </ol>
              {str(s, "cta_label") && (
                <a className="vp-seo__toc-cta" href={str(s, "cta_url") || "/collections/pod-systems"}>
                  {str(s, "cta_label")}
                </a>
              )}
            </nav>
          )}
          <SeoGuideFold more={str(s, "read_more_label") || "Read the full guide"} less={str(s, "read_less_label") || "Show less"}>
            {body}
          </SeoGuideFold>
        </div>
      </div>
    </section>
  );
}

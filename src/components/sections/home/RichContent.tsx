import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { ShopImage } from "@/components/ui/ShopImage";

/** Wrap every table so wide tables scroll sideways on phones instead of breaking the page. */
const wrapTables = (html: string) =>
  html.replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="vp-doc__table">${t}</div>`);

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
          <article className="vp-doc" dangerouslySetInnerHTML={{ __html: wrapTables(html) }} />
        </div>
      </div>
    </section>
  );
}

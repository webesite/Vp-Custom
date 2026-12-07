import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import Link from "next/link";
import { imageUrl, refHandle, str } from "@/lib/theme/settings";
import { getProductsByHandles, type CardProduct } from "@/lib/data/products";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { ShopImage } from "@/components/ui/ShopImage";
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
export default async function SeoGuide({ section }: SectionProps) {
  const s = section.settings;
  const blocks = orderedBlocks(section);
  // every product the chapters and pick rows point at, loaded in one go
  const handles = new Set<string>();
  for (const b of blocks) {
    if (b.type === "chapter") handles.add(refHandle(str(b.settings, "product")));
    if (b.type === "products") for (const i of [1, 2, 3, 4]) handles.add(refHandle(str(b.settings, `product_${i}`)));
  }
  handles.delete("");
  const [list, fmt] = await Promise.all([handles.size ? getProductsByHandles([...handles]) : Promise.resolve([] as CardProduct[]), getMoneyFormats()]);
  const byHandle = new Map(list.map((p) => [p.handle, p]));
  const money = (n: number) => formatMoney(n, fmt.money);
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
          const product = byHandle.get(refHandle(str(bs, "product")));
          const ownImage = str(bs, "image");
          const media = ownImage ? (
            <figure className="vp-seo__media">
              <ShopImage src={imageUrl(ownImage)} width={800} alt={str(bs, "image_alt") || heading} sizes="(max-width: 900px) 90vw, 360px" />
              {str(bs, "image_alt") && <figcaption className="vp-seo__media-cap">{str(bs, "image_alt")}</figcaption>}
            </figure>
          ) : product?.image ? (
            <figure className="vp-seo__media">
              <Link href={product.url} className="vp-seo__media-img" tabIndex={-1}>
                <ShopImage src={product.image.url} width={700} alt={`${product.title} in the UAE`} sizes="(max-width: 900px) 70vw, 320px" imgWidth={product.image.width} imgHeight={product.image.height} />
              </Link>
              <figcaption className="vp-seo__media-cap">
                <span className="vp-seo__media-vendor">{product.vendor}</span>
                <Link href={product.url} className="vp-seo__media-title">
                  {product.title}
                </Link>
                <span className="vp-seo__media-price">
                  {money(product.price)}
                  {product.compareAtPrice > product.price && <s>{money(product.compareAtPrice)}</s>}
                </span>
                <Link href={product.url} className="vp-seo__media-btn">
                  {str(s, "product_button") || "View product"}
                </Link>
              </figcaption>
            </figure>
          ) : null;
          const side = str(bs, "image_side") === "left" ? " vp-seo__chapter--left" : "";
          return (
            <article key={b.id} id={toc[n]?.id} className={`vp-seo__chapter${media ? " vp-seo__chapter--media" + side : ""}`}>
              <h2 className="vp-seo__h2">
                <span className="vp-seo__num" aria-hidden="true">
                  {String(n + 1).padStart(2, "0")}
                </span>
                {heading}
              </h2>
              {media ? (
                <div className="vp-seo__split">
                  <div className="vp-seo__rte" dangerouslySetInnerHTML={{ __html: str(bs, "content") }} />
                  {media}
                </div>
              ) : (
                <div className="vp-seo__rte" dangerouslySetInnerHTML={{ __html: str(bs, "content") }} />
              )}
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
        if (b.type === "products") {
          const picks = [1, 2, 3, 4].map((i) => byHandle.get(refHandle(str(bs, `product_${i}`)))).filter((p): p is CardProduct => !!p);
          if (!picks.length) return null;
          return (
            <div key={b.id} className="vp-seo__picks">
              {str(bs, "heading") && <p className="vp-seo__picks-title">{str(bs, "heading")}</p>}
              <ul>
                {picks.map((p) => (
                  <li key={p.id}>
                    <Link href={p.url} className="vp-seo__pick">
                      <span className="vp-seo__pick-img">
                        {p.image && <ShopImage src={p.image.url} width={400} alt={p.title} sizes="(max-width: 640px) 45vw, 200px" imgWidth={p.image.width} imgHeight={p.image.height} />}
                      </span>
                      <span className="vp-seo__pick-vendor">{p.vendor}</span>
                      <span className="vp-seo__pick-title">{p.title}</span>
                      <span className="vp-seo__pick-price">{money(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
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

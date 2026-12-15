import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { orderedBlocks } from "@/lib/theme/store";
import { parseGid } from "@/lib/db";
import { getCollectionVmMetafields, getSiteSettings } from "@/lib/data/site-config";
import { splitLines } from "./Juul1Info";
import { fixCaps, tidyHtml } from "@/lib/tidy-html";

/** sections/shop-guide.liquid */
export default async function ShopGuide({ section, ctx }: SectionProps) {
  const colIdNum = ctx?.collection ? parseGid(ctx.collection.id, "Collection") : null;
  const [siteSettings, vm] = await Promise.all([
    getSiteSettings(),
    colIdNum ? getCollectionVmMetafields(colIdNum) : Promise.resolve({} as Record<string, unknown>),
  ]);
  const flavorFamilies = siteSettings.collectionPage?.flavorFamilies ?? [];
  const vmSubtitle = typeof vm.hero_subtitle === "string" ? vm.hero_subtitle.trim() : "";
  const vmGuideCards = Array.isArray(vm.guide_cards)
    ? (vm.guide_cards as {
        heading?: string;
        content?: string;
        feature1Title?: string;
        feature1Text?: string;
        feature2Title?: string;
        feature2Text?: string;
        feature3Title?: string;
        feature3Text?: string;
      }[]).filter((g) => g?.heading || g?.content)
    : [];
  const vmShopComp = (vm.shop_comparison && typeof vm.shop_comparison === "object" ? vm.shop_comparison : null) as {
    heading?: string;
    intro?: string;
    colFeature?: string;
    colOne?: string;
    colTwo?: string;
    rows?: { feature?: string; value1?: string; value2?: string }[];
  } | null;
  const vmWhyUs = (vm.why_us && typeof vm.why_us === "object" ? vm.why_us : null) as {
    heading?: string;
    bullets?: string[];
    sideTitle?: string;
    sideText?: string;
  } | null;
  // Everything renders as one clean document: headings, paragraphs, lists and a plain table, no cards or boxes.
  type Part =
    | { kind: "text"; key: string; heading: string; html: string; points: { title: string; text: string }[] }
    | { kind: "table"; key: string; heading: string; intro: string; cols: string[]; rows: string[][] }
    | { kind: "list"; key: string; heading: string; items: string[]; note: { title: string; text: string } | null };
  const parts: Part[] = [];
  vmGuideCards.forEach((gc, i) =>
    parts.push({
      kind: "text",
      key: `vm-gc-${i}`,
      heading: fixCaps((gc.heading ?? "").trim()),
      html: tidyHtml(gc.content ?? "", gc.heading ?? ""),
      points: [
        { title: gc.feature1Title ?? "", text: gc.feature1Text ?? "" },
        { title: gc.feature2Title ?? "", text: gc.feature2Text ?? "" },
        { title: gc.feature3Title ?? "", text: gc.feature3Text ?? "" },
      ].filter((x) => x.title.trim()),
    }),
  );
  for (const b of orderedBlocks(section)) {
    const bs = b.settings;
    if (b.type === "guide_card") {
      if (vmGuideCards.length) continue;
      parts.push({
        kind: "text",
        key: b.id,
        heading: fixCaps(str(bs, "heading").trim()),
        html: tidyHtml(str(bs, "content"), str(bs, "heading")),
        points: [1, 2, 3].map((n) => ({ title: str(bs, `feature${n}_title`), text: str(bs, `feature${n}_text`) })).filter((x) => x.title),
      });
    } else if (b.type === "comparison") {
      const rows = vmShopComp?.rows?.length
        ? vmShopComp.rows.map((r) => [String(r.feature ?? ""), String(r.value1 ?? ""), String(r.value2 ?? "")])
        : str(bs, "rows")
            .split(/\r?\n/)
            .map((r) => r.trim().split("|").map((c) => c.trim()))
            .filter((c) => c[0]);
      parts.push({
        kind: "table",
        key: b.id,
        heading: fixCaps(vmShopComp?.heading?.trim() || str(bs, "heading")),
        intro: vmShopComp?.intro?.trim() || str(bs, "intro"),
        cols: [vmShopComp?.colFeature?.trim() || str(bs, "col_feature"), vmShopComp?.colOne?.trim() || str(bs, "col_one"), vmShopComp?.colTwo?.trim() || str(bs, "col_two")],
        rows,
      });
    } else if (b.type === "why_us") {
      const sideTitle = str(bs, "side_title");
      parts.push({
        kind: "list",
        key: b.id,
        heading: fixCaps(vmWhyUs?.heading?.trim() || str(bs, "heading")),
        items: vmWhyUs?.bullets?.length ? vmWhyUs.bullets : splitLines(str(bs, "bullets")),
        note: sideTitle ? { title: sideTitle, text: str(bs, "side_text") } : null,
      });
    }
  }
  if (!parts.length && (vmSubtitle || flavorFamilies.length)) {
    parts.push({ kind: "text", key: "fallback", heading: "", html: vmSubtitle ? `<p>${vmSubtitle}</p>` : "", points: flavorFamilies.map((ff) => ({ title: ff.name, text: ff.desc })) });
  }
  if (!parts.length) return null;
  // the first heading becomes the big page-style title above the sheet
  const title = parts[0].heading;
  parts[0] = { ...parts[0], heading: "" };

  return (
    <section className="vp-cdoc-wrap">
      <div className="vp-cdoc-grid">
      <article className="vp-cdoc vp-prose">
        {title && <h2 className="vp-cdoc__title">{title}</h2>}
        {parts.map((pt) => (
          <div key={pt.key} id={`guide-${pt.key}`} className="vp-cdoc__part">
            {pt.heading && <h2>{pt.heading}</h2>}
            {pt.kind === "text" && (
              <>
                {pt.html && <div className="vp-cdoc__body" dangerouslySetInnerHTML={{ __html: pt.html }} />}
                {pt.points.length > 0 && (
                  <ul className="vp-cdoc__points">
                    {pt.points.map((x, i) => (
                      <li key={i}>
                        <b>{x.title}</b>
                        {x.text && <span>{x.text}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            {pt.kind === "table" && (
              <>
                {pt.intro && <p>{pt.intro}</p>}
                <div className="vp-cdoc__table">
                  <table>
                    <thead>
                      <tr>{pt.cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {pt.rows.map((r, i) => (
                        <tr key={i}>
                          {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {pt.kind === "list" && (
              <>
                <ul className="vp-cdoc__checks">
                  {pt.items.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
                {pt.note && (
                  <p className="vp-cdoc__note">
                    <b>{pt.note.title}</b> {pt.note.text}
                  </p>
                )}
              </>
            )}
          </div>
        ))}
      </article>
      </div>
    </section>
  );
}

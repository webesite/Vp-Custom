import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { guard } from "@/lib/admin/guard";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { getCollection } from "@/lib/admin/collections";
import { CollectionForm, type CollectionEditorDetail } from "./collection-form";
import type {
  CollectionAuthenticityData,
  CollectionComparisonData,
  CollectionFlavorsData,
  CollectionGuideCardData,
  CollectionInfoData,
  CollectionPackagingData,
  CollectionReviewsData,
  CollectionShopComparisonData,
  CollectionWhyUsData,
} from "./actions";

interface ThemeSectionJson {
  type?: string;
  settings?: Record<string, unknown>;
  blocks?: Record<string, { type?: string; settings?: Record<string, unknown> }>;
  block_order?: string[];
}

function parseJson<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function orderedThemeBlocks(sec?: ThemeSectionJson) {
  if (!sec?.blocks) return [];
  const order = sec.block_order ?? Object.keys(sec.blocks);
  return order.map((k) => sec.blocks?.[k]).filter((b): b is { type?: string; settings?: Record<string, unknown> } => Boolean(b));
}

export const dynamic = "force-dynamic";
export const metadata = { title: `Edit category | ${ADMIN_BRAND.adminTitle}` };

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await guard();
  const { id } = await params;
  const saved = (await searchParams).saved || "";
  if (!/^\d+$/.test(id)) notFound();

  const detail = await getCollection(id).catch(() => null);
  if (!detail) notFound();

  const cid = Number(id);
  const mfMap = new Map(detail.metafields.map((m) => [`${m.namespace}.${m.key}`, m.value]));

  let faqs: { id?: string; question: string; answer: string }[] = [];
  const rawFaqs = mfMap.get("vm.faqs");
  if (rawFaqs) {
    try {
      const parsed = JSON.parse(rawFaqs) as unknown[];
      if (Array.isArray(parsed)) {
        faqs = parsed.map((f, idx) => {
          const item = (f && typeof f === "object" ? f : {}) as { question?: string; answer?: string; q?: string; a?: string };
          return {
            id: String(idx),
            question: item.question ?? item.q ?? "",
            answer: item.answer ?? item.a ?? "",
          };
        });
      }
    } catch {
      faqs = [];
    }
  }

  const [products, colRow] = await Promise.all([
    sql<{ id: string; title: string; status: string }>(
      `SELECT p.id::text, p.title, upper(p.status) AS status
         FROM collection_products cp
         JOIN products p ON p.id = cp.product_id
        WHERE cp.collection_id = $1
        ORDER BY lower(p.title)`,
      [cid],
    ),
    sql<{ template_suffix: string | null }>("SELECT template_suffix FROM collections WHERE id = $1", [cid]),
  ]);

  const suffix = colRow[0]?.template_suffix;
  const tplName = suffix ? `templates/collection.${suffix}.json` : "templates/collection.json";
  const tplRows = await sql<{ content: string }>("SELECT content FROM theme_files WHERE filename = $1", [tplName]).catch(() => []);
  const tplJson = parseJson<{ sections?: Record<string, ThemeSectionJson> }>(tplRows[0]?.content);
  const tplSections = Object.values(tplJson?.sections ?? {});
  const findSec = (type: string) => tplSections.find((s) => s.type === type);

  const mainSec = findSec("collection");
  const faqSec = findSec("faq");
  const infoSec = findSec("juul1-info");
  const compSec = findSec("juul1-comparison");
  const authSec = findSec("juul1-authenticity");
  const packSec = findSec("juul1-packaging");
  const flavorsSec = findSec("juul1-flavors");
  const guideSec = findSec("shop-guide");
  const revSec = findSec("collection-reviews");

  if (!faqs.length && faqSec) {
    faqs = orderedThemeBlocks(faqSec)
      .map((b, idx) => ({
        id: `tpl-faq-${idx}`,
        question: String(b.settings?.question ?? ""),
        answer: String(b.settings?.answer ?? ""),
      }))
      .filter((f) => f.question.trim());
  }

  const info: CollectionInfoData = parseJson<CollectionInfoData>(mfMap.get("vm.info")) ?? {
    guideHeading: String(infoSec?.settings?.guide_heading ?? ""),
    guideBody: String(infoSec?.settings?.guide_body ?? ""),
  };

  const comparison: CollectionComparisonData = parseJson<CollectionComparisonData>(mfMap.get("vm.comparison")) ?? {
    heading: String(compSec?.settings?.heading ?? ""),
    featureLabel: String(compSec?.settings?.feature_label ?? "Feature"),
    col1Title: String(compSec?.settings?.col_1_title ?? ""),
    col2Title: String(compSec?.settings?.col_2_title ?? ""),
    rows: orderedThemeBlocks(compSec).map((b) => ({
      feature: String(b.settings?.feature ?? ""),
      value1: String(b.settings?.value_1 ?? ""),
      value2: String(b.settings?.value_2 ?? ""),
    })),
  };

  const authenticity: CollectionAuthenticityData = parseJson<CollectionAuthenticityData>(mfMap.get("vm.authenticity")) ?? {
    protectedHeading: String(authSec?.settings?.protected_heading ?? ""),
    protectedText: String(authSec?.settings?.protected_text ?? ""),
    identifyHeading: String(authSec?.settings?.identify_heading ?? ""),
    points: orderedThemeBlocks(authSec).map((b) => ({
      title: String(b.settings?.title ?? ""),
      text: String(b.settings?.text ?? ""),
    })),
  };

  const splitLines = (v: unknown) =>
    String(v ?? "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

  const parsedPack = parseJson<Partial<CollectionPackagingData>>(mfMap.get("vm.packaging"));
  const packaging: CollectionPackagingData = {
    heading: parsedPack?.heading ?? String(packSec?.settings?.heading ?? ""),
    subtitle: parsedPack?.subtitle ?? String(packSec?.settings?.subtitle ?? ""),
    oldToggleLabel: parsedPack?.oldToggleLabel ?? String(packSec?.settings?.old_toggle_label ?? ""),
    oldImage: parsedPack?.oldImage ?? String(packSec?.settings?.old_image ?? ""),
    oldBadge: parsedPack?.oldBadge ?? String(packSec?.settings?.old_badge ?? ""),
    oldSpecsHeading: parsedPack?.oldSpecsHeading ?? String(packSec?.settings?.old_specs_heading ?? ""),
    oldSpecs: parsedPack?.oldSpecs ?? splitLines(packSec?.settings?.old_specs),
    newToggleLabel: parsedPack?.newToggleLabel ?? String(packSec?.settings?.new_toggle_label ?? ""),
    newImage: parsedPack?.newImage ?? String(packSec?.settings?.new_image ?? ""),
    newBadge: parsedPack?.newBadge ?? String(packSec?.settings?.new_badge ?? ""),
    newSpecsHeading: parsedPack?.newSpecsHeading ?? String(packSec?.settings?.new_specs_heading ?? ""),
    newSpecs: parsedPack?.newSpecs ?? splitLines(packSec?.settings?.new_specs),
  };

  const flavors: CollectionFlavorsData = parseJson<CollectionFlavorsData>(mfMap.get("vm.flavors")) ?? {
    heading: String(flavorsSec?.settings?.heading ?? ""),
    packNote: String(flavorsSec?.settings?.pack_note ?? ""),
    strengthLabel: String(flavorsSec?.settings?.strength_label ?? ""),
    items: orderedThemeBlocks(flavorsSec).map((b) => ({
      name: String(b.settings?.name ?? ""),
      color: String(b.settings?.color ?? "#10b981"),
      profile: String(b.settings?.profile ?? ""),
      desc: String(b.settings?.desc ?? ""),
      strength: String(b.settings?.strength ?? ""),
      price: String(b.settings?.price ?? ""),
    })),
  };

  const guideCards: CollectionGuideCardData[] =
    parseJson<CollectionGuideCardData[]>(mfMap.get("vm.guide_cards")) ??
    orderedThemeBlocks(guideSec)
      .filter((b) => b.type === "guide_card")
      .map((b) => ({
        heading: String(b.settings?.heading ?? ""),
        content: String(b.settings?.content ?? ""),
        feature1Title: String(b.settings?.feature1_title ?? ""),
        feature1Text: String(b.settings?.feature1_text ?? ""),
        feature2Title: String(b.settings?.feature2_title ?? ""),
        feature2Text: String(b.settings?.feature2_text ?? ""),
        feature3Title: String(b.settings?.feature3_title ?? ""),
        feature3Text: String(b.settings?.feature3_text ?? ""),
      }));

  const shopCompBlock = orderedThemeBlocks(guideSec).find((b) => b.type === "comparison");
  const shopComparison: CollectionShopComparisonData =
    parseJson<CollectionShopComparisonData>(mfMap.get("vm.shop_comparison")) ?? {
      heading: String(shopCompBlock?.settings?.heading ?? ""),
      intro: String(shopCompBlock?.settings?.intro ?? ""),
      colFeature: String(shopCompBlock?.settings?.col_feature ?? "Features"),
      colOne: String(shopCompBlock?.settings?.col_one ?? ""),
      colTwo: String(shopCompBlock?.settings?.col_two ?? ""),
      rows: String(shopCompBlock?.settings?.rows ?? "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const [feature = "", value1 = "", value2 = ""] = l.split("|").map((x) => x.trim());
          return { feature, value1, value2 };
        }),
    };

  const whyUsBlock = orderedThemeBlocks(guideSec).find((b) => b.type === "why_us");
  const whyUs: CollectionWhyUsData =
    parseJson<CollectionWhyUsData>(mfMap.get("vm.why_us")) ?? {
      heading: String(whyUsBlock?.settings?.heading ?? ""),
      bullets: String(whyUsBlock?.settings?.bullets ?? "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
      sideTitle: String(whyUsBlock?.settings?.side_title ?? ""),
      sideText: String(whyUsBlock?.settings?.side_text ?? ""),
    };

  const reviews: CollectionReviewsData =
    parseJson<CollectionReviewsData>(mfMap.get("vm.reviews")) ?? {
      heading: String(revSec?.settings?.heading ?? ""),
      score: String(revSec?.settings?.score ?? ""),
      scoreNote: String(revSec?.settings?.score_note ?? ""),
      highlight1: String(revSec?.settings?.highlight_1 ?? ""),
      highlight2: String(revSec?.settings?.highlight_2 ?? ""),
      highlight3: String(revSec?.settings?.highlight_3 ?? ""),
      items: orderedThemeBlocks(revSec).map((b) => ({
        author: String(b.settings?.author ?? ""),
        rating: Math.max(1, Math.min(5, Number(b.settings?.rating ?? 5) || 5)),
        date: String(b.settings?.date ?? ""),
        tag: String(b.settings?.tag ?? ""),
        comment: String(b.settings?.comment ?? ""),
      })),
    };

  const editorDetail: CollectionEditorDetail = {
    id: String(cid),
    handle: detail.handle,
    title: detail.title,
    descriptionHtml: detail.descriptionHtml || "",
    imageUrl: detail.image || "",
    sortOrder: detail.sortOrder || "manual",
    seoTitle: detail.seo.title || "",
    seoDescription: detail.seo.description || "",
    badge: mfMap.get("vm.badge") || mfMap.get("custom.badge") || String(mainSec?.settings?.eyebrow ?? ""),
    heroSubtitle: mfMap.get("vm.hero_subtitle") || mfMap.get("custom.hero_subtitle") || String(mainSec?.settings?.description ?? ""),
    contentHtml: mfMap.get("vm.content_html") || "",
    showAsCard: (mfMap.get("vm.show_as_card") ?? mfMap.get("custom.show_as_card")) === "true",
    info,
    comparison,
    authenticity,
    packaging,
    guideCards,
    shopComparison,
    whyUs,
    reviews,
    flavors,
    hasSections: {
      info: Boolean(infoSec || mfMap.get("vm.info")),
      comparison: Boolean(compSec || mfMap.get("vm.comparison")),
      authenticity: Boolean(authSec || mfMap.get("vm.authenticity")),
      packaging: Boolean(packSec || mfMap.get("vm.packaging")),
      flavors: Boolean(flavorsSec || mfMap.get("vm.flavors")),
      guideCards: Boolean(guideCards.length || guideSec || mfMap.get("vm.guide_cards")),
      shopComparison: Boolean(shopCompBlock || mfMap.get("vm.shop_comparison")),
      whyUs: Boolean(whyUsBlock || mfMap.get("vm.why_us")),
      reviews: Boolean(revSec || mfMap.get("vm.reviews")),
    },
  };

  return (
    <CollectionForm
      key={`${cid}:${saved}`}
      detail={editorDetail}
      rules={[]}
      products={products.map((p) => ({ numericId: p.id, title: p.title, status: p.status }))}
      faqs={faqs}
    />
  );
}

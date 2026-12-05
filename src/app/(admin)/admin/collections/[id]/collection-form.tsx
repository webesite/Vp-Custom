"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Plus, Trash2 } from "lucide-react";
import { RichText } from "../../_components/rich-text";
import { Field, ImageInput, ListEditor, SaveBar, Section, Toggle, inputCls, useDirty, useSaver } from "../../_components/kit";
import { deleteCollectionAction } from "../actions";
import {
  saveCollectionEditorAction,
  type CollectionAuthenticityData,
  type CollectionComparisonData,
  type CollectionFlavorsData,
  type CollectionGuideCardData,
  type CollectionInfoData,
  type CollectionPackagingData,
  type CollectionReviewsData,
  type CollectionShopComparisonData,
  type CollectionWhyUsData,
} from "./actions";

const SORTS: [string, string][] = [
  ["manual", "Manual"],
  ["best-selling", "Best selling"],
  ["title-ascending", "Title A–Z"],
  ["title-descending", "Title Z–A"],
  ["price-ascending", "Price low–high"],
  ["price-descending", "Price high–low"],
  ["created-descending", "Newest"],
  ["created-ascending", "Oldest"],
];

export interface CollectionEditorDetail {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  imageUrl: string;
  sortOrder: string;
  seoTitle: string;
  seoDescription: string;
  badge: string;
  heroSubtitle: string;
  showAsCard: boolean;
  info: CollectionInfoData;
  comparison: CollectionComparisonData;
  authenticity: CollectionAuthenticityData;
  packaging: CollectionPackagingData;
  guideCards: CollectionGuideCardData[];
  shopComparison: CollectionShopComparisonData;
  whyUs: CollectionWhyUsData;
  reviews: CollectionReviewsData;
  flavors: CollectionFlavorsData;
  hasSections: {
    info: boolean;
    comparison: boolean;
    authenticity: boolean;
    packaging: boolean;
    flavors: boolean;
    guideCards: boolean;
    shopComparison: boolean;
    whyUs: boolean;
    reviews: boolean;
  };
}

export function CollectionForm({
  detail,
  rules,
  products,
  faqs: faqsIn,
}: {
  detail: CollectionEditorDetail;
  rules: { column: string; relation: string; condition: string }[];
  products: { numericId: string; title: string; status: string }[];
  faqs: { id?: string; question: string; answer: string }[];
}) {
  const router = useRouter();
  const [f, setF] = useState({
    title: detail.title,
    handle: detail.handle,
    descriptionHtml: detail.descriptionHtml,
    imageUrl: detail.imageUrl,
    sortOrder: detail.sortOrder,
    seoTitle: detail.seoTitle,
    seoDescription: detail.seoDescription,
    badge: detail.badge,
    heroSubtitle: detail.heroSubtitle,
    showAsCard: !!detail.showAsCard,
  });
  const [faqs, setFaqs] = useState<{ id?: string; question: string; answer: string }[]>(faqsIn);
  const [info, setInfo] = useState<CollectionInfoData>(detail.info);
  const [comparison, setComparison] = useState<CollectionComparisonData>(detail.comparison);
  const [authenticity, setAuthenticity] = useState<CollectionAuthenticityData>(detail.authenticity);
  const [packaging, setPackaging] = useState<CollectionPackagingData>(detail.packaging);
  const [guideCards, setGuideCards] = useState<CollectionGuideCardData[]>(detail.guideCards);
  const [shopComparison, setShopComparison] = useState<CollectionShopComparisonData>(detail.shopComparison);
  const [whyUs, setWhyUs] = useState<CollectionWhyUsData>(detail.whyUs);
  const [reviews, setReviews] = useState<CollectionReviewsData>(detail.reviews);
  const [flavors, setFlavors] = useState<CollectionFlavorsData>(detail.flavors);
  const { dirty } = useDirty({ f, faqs, info, comparison, authenticity, packaging, guideCards, shopComparison, whyUs, reviews, flavors });
  const { saving, message, run } = useSaver();
  const [confirmDel, setConfirmDel] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const numericId = String(detail.id).split("/").pop();

  async function save() {
    const ok = await run(() =>
      saveCollectionEditorAction({
        id: detail.id,
        title: f.title,
        handle: f.handle,
        descriptionHtml: f.descriptionHtml,
        imageUrl: f.imageUrl,
        sortOrder: f.sortOrder,
        seoTitle: f.seoTitle,
        seoDescription: f.seoDescription,
        badge: f.badge,
        heroSubtitle: f.heroSubtitle,
        showAsCard: f.showAsCard,
        faqs: faqs.map((q) => ({ question: q.question, answer: q.answer })),
        info,
        comparison,
        authenticity,
        packaging,
        guideCards,
        shopComparison,
        whyUs,
        reviews,
        flavors,
      }),
    );
    if (ok) router.replace(`/admin/collections/${numericId}?saved=${Date.now()}`);
  }

  async function remove() {
    const r = await deleteCollectionAction(detail.id);
    if (r.ok) router.replace("/admin/collections");
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Link href="/admin/collections" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60" aria-label="Back"><ArrowLeft size={18} /></Link>
        <h1 className="flex-1 text-xl font-semibold text-slate-900">{f.title || "Collection"}</h1>
        <a href={`/collections/${detail.handle}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60"><ExternalLink size={15} /> View</a>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Section title="Collection">
            <div className="space-y-4">
              <Field label="Title"><input value={f.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} /></Field>
              <Field label="Hero subtitle (under the title on the collection page)"><input value={f.heroSubtitle} onChange={(e) => set({ heroSubtitle: e.target.value })} className={inputCls} /></Field>
              {!detail.hasSections.info && (
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-600">Description</span>
                  <RichText value={f.descriptionHtml} onChange={(v) => set({ descriptionHtml: v })} minHeight={160} />
                </div>
              )}
            </div>
          </Section>

          {detail.hasSections.info && (
            <Section title="Guide & Info Section" desc="Main info block shown below the products on this category page.">
              <div className="space-y-4">
                <Field label="Section heading">
                  <input value={info.guideHeading} onChange={(e) => setInfo((x) => ({ ...x, guideHeading: e.target.value }))} className={inputCls} />
                </Field>
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-600">Guide content</span>
                  <RichText value={info.guideBody} onChange={(v) => setInfo((x) => ({ ...x, guideBody: v }))} minHeight={140} />
                </div>
              </div>
            </Section>
          )}

          {detail.hasSections.guideCards && (
            <Section title={`Buying Guide Cards (${guideCards.length})`} desc="Guide sections shown on this category page.">
              <div className="space-y-4">
                {guideCards.map((gc, i) => (
                  <div key={i} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                    <div className="flex items-center gap-2">
                      <input
                        value={gc.heading}
                        onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))}
                        placeholder="Guide heading"
                        className={`${inputCls} font-semibold`}
                      />
                      <button
                        type="button"
                        onClick={() => setGuideCards((l) => l.filter((_, j) => j !== i))}
                        className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove guide card"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <RichText
                      value={gc.content}
                      onChange={(html) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, content: html } : x)))}
                      minHeight={130}
                      placeholder="Write guide content..."
                    />
                    {(gc.feature1Title || gc.feature1Text || gc.feature2Title || gc.feature2Text || gc.feature3Title || gc.feature3Text) && (
                      <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
                        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                          <input
                            value={gc.feature1Title ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature1Title: e.target.value } : x)))}
                            placeholder="Highlight 1 title"
                            className={inputCls}
                          />
                          <textarea
                            rows={2}
                            value={gc.feature1Text ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature1Text: e.target.value } : x)))}
                            placeholder="Highlight 1 text"
                            className={inputCls}
                          />
                        </div>
                        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                          <input
                            value={gc.feature2Title ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature2Title: e.target.value } : x)))}
                            placeholder="Highlight 2 title"
                            className={inputCls}
                          />
                          <textarea
                            rows={2}
                            value={gc.feature2Text ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature2Text: e.target.value } : x)))}
                            placeholder="Highlight 2 text"
                            className={inputCls}
                          />
                        </div>
                        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                          <input
                            value={gc.feature3Title ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature3Title: e.target.value } : x)))}
                            placeholder="Highlight 3 title"
                            className={inputCls}
                          />
                          <textarea
                            rows={2}
                            value={gc.feature3Text ?? ""}
                            onChange={(e) => setGuideCards((l) => l.map((x, j) => (j === i ? { ...x, feature3Text: e.target.value } : x)))}
                            placeholder="Highlight 3 text"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setGuideCards((l) => [...l, { heading: "", content: "" }])}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
                >
                  <Plus size={15} /> Add guide card
                </button>
              </div>
            </Section>
          )}

          {detail.hasSections.flavors && (
            <Section title={`Signature Flavors (${flavors.items.length})`} desc="Flavor cards shown in the Signature Flavors slider.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Section heading">
                    <input value={flavors.heading} onChange={(e) => setFlavors((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Top note (e.g. PODS PER PACK)">
                    <input value={flavors.packNote} onChange={(e) => setFlavors((x) => ({ ...x, packNote: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Strength label (e.g. STRENGTH)">
                    <input value={flavors.strengthLabel} onChange={(e) => setFlavors((x) => ({ ...x, strengthLabel: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
                <div className="space-y-3">
                  {flavors.items.map((fl, i) => (
                    <div key={i} className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                        <input
                          value={fl.name}
                          onChange={(e) =>
                            setFlavors((x) => ({
                              ...x,
                              items: x.items.map((f, j) => (j === i ? { ...f, name: e.target.value } : f)),
                            }))
                          }
                          placeholder="Flavor name (e.g. Menthol 5%)"
                          className={`${inputCls} font-semibold sm:col-span-2`}
                        />
                        <input
                          value={fl.strength}
                          onChange={(e) =>
                            setFlavors((x) => ({
                              ...x,
                              items: x.items.map((f, j) => (j === i ? { ...f, strength: e.target.value } : f)),
                            }))
                          }
                          placeholder="Strength (e.g. 5%)"
                          className={inputCls}
                        />
                        <input
                          value={fl.price}
                          onChange={(e) =>
                            setFlavors((x) => ({
                              ...x,
                              items: x.items.map((f, j) => (j === i ? { ...f, price: e.target.value } : f)),
                            }))
                          }
                          placeholder="Price (e.g. Dhs. 85.00)"
                          className={inputCls}
                        />
                        <div className="flex items-center gap-2">
                          <label className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600">
                            <input
                              type="color"
                              value={/^#[0-9a-f]{6}$/i.test(fl.color) ? fl.color : "#10b981"}
                              onChange={(e) =>
                                setFlavors((x) => ({
                                  ...x,
                                  items: x.items.map((f, j) => (j === i ? { ...f, color: e.target.value } : f)),
                                }))
                              }
                              className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                            />
                            <span>Pod color</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setFlavors((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))}
                            className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove flavor"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={fl.desc}
                        onChange={(e) =>
                          setFlavors((x) => ({
                            ...x,
                            items: x.items.map((f, j) => (j === i ? { ...f, desc: e.target.value } : f)),
                          }))
                        }
                        placeholder="Short flavor description..."
                        className={inputCls}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setFlavors((x) => ({
                        ...x,
                        items: [...x.items, { name: "", color: "#10b981", profile: "", desc: "", strength: "", price: "" }],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
                  >
                    <Plus size={15} /> Add flavor
                  </button>
                </div>
              </div>
            </Section>
          )}

          {detail.hasSections.comparison && (
            <Section title={`Comparison Table (${comparison.rows.length} rows)`} desc="Side-by-side comparison table shown on this category page.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Section heading">
                    <input value={comparison.heading} onChange={(e) => setComparison((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Feature column title">
                    <input value={comparison.featureLabel} onChange={(e) => setComparison((x) => ({ ...x, featureLabel: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Column 1 title">
                    <input value={comparison.col1Title} onChange={(e) => setComparison((x) => ({ ...x, col1Title: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Column 2 title">
                    <input value={comparison.col2Title} onChange={(e) => setComparison((x) => ({ ...x, col2Title: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
                <ListEditor
                  items={comparison.rows}
                  onChange={(rows) => setComparison((x) => ({ ...x, rows }))}
                  addLabel="Add comparison row"
                  newItem={() => ({ feature: "", value1: "", value2: "" })}
                  itemLabel={(x) => x.feature || "New row"}
                  fields={[
                    { key: "feature", label: "Feature", wide: true },
                    { key: "value1", label: comparison.col1Title || "Column 1" },
                    { key: "value2", label: comparison.col2Title || "Column 2" },
                  ]}
                />
              </div>
            </Section>
          )}

          {detail.hasSections.shopComparison && (
            <Section title={`Side-by-Side Comparison (${shopComparison.rows.length} rows)`} desc="Comparison table shown inside the buying guide.">
              <div className="space-y-4">
                <Field label="Heading">
                  <input value={shopComparison.heading} onChange={(e) => setShopComparison((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                </Field>
                <Field label="Intro text">
                  <textarea rows={2} value={shopComparison.intro} onChange={(e) => setShopComparison((x) => ({ ...x, intro: e.target.value }))} className={inputCls} />
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Feature column">
                    <input value={shopComparison.colFeature} onChange={(e) => setShopComparison((x) => ({ ...x, colFeature: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Column 1">
                    <input value={shopComparison.colOne} onChange={(e) => setShopComparison((x) => ({ ...x, colOne: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Column 2">
                    <input value={shopComparison.colTwo} onChange={(e) => setShopComparison((x) => ({ ...x, colTwo: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
                <ListEditor
                  items={shopComparison.rows}
                  onChange={(rows) => setShopComparison((x) => ({ ...x, rows }))}
                  addLabel="Add comparison row"
                  newItem={() => ({ feature: "", value1: "", value2: "" })}
                  itemLabel={(x) => x.feature || "New row"}
                  fields={[
                    { key: "feature", label: "Feature", wide: true },
                    { key: "value1", label: shopComparison.colOne || "Column 1" },
                    { key: "value2", label: shopComparison.colTwo || "Column 2" },
                  ]}
                />
              </div>
            </Section>
          )}

          {detail.hasSections.packaging && (
            <Section title="Packaging Showcase" desc="Old vs New packaging images, badges & spec points.">
              <div className="space-y-4">
                <Field label="Heading">
                  <input value={packaging.heading} onChange={(e) => setPackaging((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                </Field>
                <Field label="Subtitle">
                  <textarea rows={2} value={packaging.subtitle} onChange={(e) => setPackaging((x) => ({ ...x, subtitle: e.target.value }))} className={inputCls} />
                </Field>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Old Packaging</p>
                    <Field label="Tab label">
                      <input value={packaging.oldToggleLabel} onChange={(e) => setPackaging((x) => ({ ...x, oldToggleLabel: e.target.value }))} className={inputCls} />
                    </Field>
                    <Field label="Badge text">
                      <input value={packaging.oldBadge} onChange={(e) => setPackaging((x) => ({ ...x, oldBadge: e.target.value }))} className={inputCls} />
                    </Field>
                    <Field label="Old pack image">
                      <ImageInput value={packaging.oldImage} onChange={(v) => setPackaging((x) => ({ ...x, oldImage: v }))} />
                    </Field>
                    <Field label="Specs heading">
                      <input value={packaging.oldSpecsHeading} onChange={(e) => setPackaging((x) => ({ ...x, oldSpecsHeading: e.target.value }))} className={inputCls} />
                    </Field>
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-600">Spec points</span>
                      {packaging.oldSpecs.map((sp, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            value={sp}
                            onChange={(e) =>
                              setPackaging((x) => ({
                                ...x,
                                oldSpecs: x.oldSpecs.map((v, j) => (j === i ? e.target.value : v)),
                              }))
                            }
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() => setPackaging((x) => ({ ...x, oldSpecs: x.oldSpecs.filter((_, j) => j !== i) }))}
                            className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove spec"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPackaging((x) => ({ ...x, oldSpecs: [...x.oldSpecs, ""] }))}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <Plus size={14} /> Add spec point
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">New Packaging</p>
                    <Field label="Tab label">
                      <input value={packaging.newToggleLabel} onChange={(e) => setPackaging((x) => ({ ...x, newToggleLabel: e.target.value }))} className={inputCls} />
                    </Field>
                    <Field label="Badge text">
                      <input value={packaging.newBadge} onChange={(e) => setPackaging((x) => ({ ...x, newBadge: e.target.value }))} className={inputCls} />
                    </Field>
                    <Field label="New pack image">
                      <ImageInput value={packaging.newImage} onChange={(v) => setPackaging((x) => ({ ...x, newImage: v }))} />
                    </Field>
                    <Field label="Specs heading">
                      <input value={packaging.newSpecsHeading} onChange={(e) => setPackaging((x) => ({ ...x, newSpecsHeading: e.target.value }))} className={inputCls} />
                    </Field>
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-600">Spec points</span>
                      {packaging.newSpecs.map((sp, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            value={sp}
                            onChange={(e) =>
                              setPackaging((x) => ({
                                ...x,
                                newSpecs: x.newSpecs.map((v, j) => (j === i ? e.target.value : v)),
                              }))
                            }
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() => setPackaging((x) => ({ ...x, newSpecs: x.newSpecs.filter((_, j) => j !== i) }))}
                            className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove spec"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPackaging((x) => ({ ...x, newSpecs: [...x.newSpecs, ""] }))}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <Plus size={14} /> Add spec point
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Section>
          )}

          {detail.hasSections.authenticity && (
            <Section title="Authenticity Section" desc="Verification & genuine product guarantee section.">
              <div className="space-y-4">
                <Field label="Guarantee heading">
                  <input value={authenticity.protectedHeading} onChange={(e) => setAuthenticity((x) => ({ ...x, protectedHeading: e.target.value }))} className={inputCls} />
                </Field>
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-600">Guarantee text</span>
                  <RichText value={authenticity.protectedText} onChange={(html) => setAuthenticity((x) => ({ ...x, protectedText: html }))} minHeight={90} />
                </div>
                <Field label="How to identify heading">
                  <input value={authenticity.identifyHeading} onChange={(e) => setAuthenticity((x) => ({ ...x, identifyHeading: e.target.value }))} className={inputCls} />
                </Field>
                <div className="space-y-3">
                  {authenticity.points.map((pt, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/40 p-3">
                      <div className="flex gap-2">
                        <input
                          value={pt.title}
                          onChange={(e) =>
                            setAuthenticity((x) => ({
                              ...x,
                              points: x.points.map((p, j) => (j === i ? { ...p, title: e.target.value } : p)),
                            }))
                          }
                          placeholder="Check point title"
                          className={`${inputCls} font-medium`}
                        />
                        <button
                          type="button"
                          onClick={() => setAuthenticity((x) => ({ ...x, points: x.points.filter((_, j) => j !== i) }))}
                          className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Remove check point"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <RichText
                        value={pt.text}
                        onChange={(html) =>
                          setAuthenticity((x) => ({
                            ...x,
                            points: x.points.map((p, j) => (j === i ? { ...p, text: html } : p)),
                          }))
                        }
                        minHeight={70}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAuthenticity((x) => ({ ...x, points: [...x.points, { title: "", text: "" }] }))}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
                  >
                    <Plus size={15} /> Add check point
                  </button>
                </div>
              </div>
            </Section>
          )}

          {detail.hasSections.whyUs && (
            <Section title="Why Shop With Us" desc="Trust bullets & authentication badge shown on this category page.">
              <div className="space-y-4">
                <Field label="Heading">
                  <input value={whyUs.heading} onChange={(e) => setWhyUs((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                </Field>
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-600">Bullet points</span>
                  {whyUs.bullets.map((b, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={b}
                        onChange={(e) =>
                          setWhyUs((x) => ({
                            ...x,
                            bullets: x.bullets.map((v, j) => (j === i ? e.target.value : v)),
                          }))
                        }
                        placeholder="Bullet point..."
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => setWhyUs((x) => ({ ...x, bullets: x.bullets.filter((_, j) => j !== i) }))}
                        className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove bullet"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setWhyUs((x) => ({ ...x, bullets: [...x.bullets, ""] }))}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <Plus size={14} /> Add bullet point
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Side box title">
                    <input value={whyUs.sideTitle} onChange={(e) => setWhyUs((x) => ({ ...x, sideTitle: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Side box text">
                    <input value={whyUs.sideText} onChange={(e) => setWhyUs((x) => ({ ...x, sideText: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
              </div>
            </Section>
          )}

          {detail.hasSections.reviews && (
            <Section title={`Category Reviews (${reviews.items.length})`} desc="Customer reviews shown on this category page.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Section heading">
                    <input value={reviews.heading} onChange={(e) => setReviews((x) => ({ ...x, heading: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Score (e.g. 4.9)">
                    <input value={reviews.score} onChange={(e) => setReviews((x) => ({ ...x, score: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Score note">
                    <input value={reviews.scoreNote} onChange={(e) => setReviews((x) => ({ ...x, scoreNote: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Highlight 1">
                    <input value={reviews.highlight1} onChange={(e) => setReviews((x) => ({ ...x, highlight1: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Highlight 2">
                    <input value={reviews.highlight2} onChange={(e) => setReviews((x) => ({ ...x, highlight2: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="Highlight 3">
                    <input value={reviews.highlight3} onChange={(e) => setReviews((x) => ({ ...x, highlight3: e.target.value }))} className={inputCls} />
                  </Field>
                </div>
                <div className="space-y-3">
                  {reviews.items.map((rv, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/40 p-3">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <input
                          value={rv.author}
                          onChange={(e) =>
                            setReviews((x) => ({
                              ...x,
                              items: x.items.map((r, j) => (j === i ? { ...r, author: e.target.value } : r)),
                            }))
                          }
                          placeholder="Customer name"
                          className={inputCls}
                        />
                        <select
                          value={rv.rating}
                          onChange={(e) =>
                            setReviews((x) => ({
                              ...x,
                              items: x.items.map((r, j) => (j === i ? { ...r, rating: Number(e.target.value) } : r)),
                            }))
                          }
                          className={inputCls}
                        >
                          <option value={5}>5 stars</option>
                          <option value={4}>4 stars</option>
                          <option value={3}>3 stars</option>
                          <option value={2}>2 stars</option>
                          <option value={1}>1 star</option>
                        </select>
                        <input
                          value={rv.date}
                          onChange={(e) =>
                            setReviews((x) => ({
                              ...x,
                              items: x.items.map((r, j) => (j === i ? { ...r, date: e.target.value } : r)),
                            }))
                          }
                          placeholder="Date (e.g. 2 days ago)"
                          className={inputCls}
                        />
                        <div className="flex gap-2">
                          <input
                            value={rv.tag}
                            onChange={(e) =>
                              setReviews((x) => ({
                                ...x,
                                items: x.items.map((r, j) => (j === i ? { ...r, tag: e.target.value } : r)),
                              }))
                            }
                            placeholder="Tag (e.g. Verified Buyer)"
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() => setReviews((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))}
                            className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove review"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={rv.comment}
                        onChange={(e) =>
                          setReviews((x) => ({
                            ...x,
                            items: x.items.map((r, j) => (j === i ? { ...r, comment: e.target.value } : r)),
                          }))
                        }
                        placeholder="Customer review comment..."
                        className={inputCls}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setReviews((x) => ({
                        ...x,
                        items: [...x.items, { author: "", rating: 5, date: "", tag: "Verified Buyer", comment: "" }],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
                  >
                    <Plus size={15} /> Add review
                  </button>
                </div>
              </div>
            </Section>
          )}

          <Section title={`FAQs (${faqs.length})`} desc="Questions shown at the bottom of this collection page.">
            <div className="space-y-3">
              {faqs.map((q, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/40 p-3">
                  <div className="flex gap-2">
                    <input
                      value={q.question}
                      onChange={(e) => setFaqs((l) => l.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
                      placeholder="Question"
                      className={`${inputCls} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() => setFaqs((l) => l.filter((_, j) => j !== i))}
                      className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove question"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <RichText
                    value={q.answer}
                    onChange={(html) => setFaqs((l) => l.map((x, j) => (j === i ? { ...x, answer: html } : x)))}
                    minHeight={80}
                    placeholder="Answer..."
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setFaqs((l) => [...l, { question: "", answer: "" }])}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
              >
                <Plus size={15} /> Add question
              </button>
            </div>
          </Section>

          <Section title="Search engine listing">
            <div className="mb-4 rounded-lg bg-slate-50 p-4">
              <p className="text-xs text-slate-500">vappods.ae › collections › {f.handle || detail.handle}</p>
              <p className="mt-0.5 truncate text-lg text-[#1a0dab]">{f.seoTitle || f.title}</p>
              <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{f.seoDescription || f.descriptionHtml.replace(/<[^>]+>/g, " ").trim().slice(0, 160)}</p>
            </div>
            <div className="space-y-3">
              <Field label="URL slug" hint="Example: juul-in-abu-dhabi">
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
                  <span className="select-none border-r border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-400">/collections/</span>
                  <input
                    value={f.handle}
                    onChange={(e) => set({ handle: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })}
                    className="w-full px-3 py-2.5 text-sm text-slate-900 outline-none"
                  />
                </div>
              </Field>
              <Field label="Page title" hint={`${f.seoTitle.length}/70`}><input value={f.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} className={inputCls} /></Field>
              <Field label="Meta description" hint={`${f.seoDescription.length}/160`}><textarea rows={3} value={f.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} className={inputCls} /></Field>
            </div>
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Image"><ImageInput value={f.imageUrl} onChange={(v) => set({ imageUrl: v })} /></Section>
          <Section title="Display">
            <div className="space-y-3">
              <Field label="Badge"><input value={f.badge} onChange={(e) => set({ badge: e.target.value })} className={inputCls} /></Field>
              <Field label="Product order">
                <select value={f.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} className={inputCls}>
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Toggle checked={f.showAsCard} onChange={(v) => set({ showAsCard: v })} label="Show as a card on the shop page" />
            </div>
          </Section>
          <Section title={`Products (${products.length})`} desc={rules.length ? "Automatic: products join when they have this tag." : "Add or remove products from each product's page."}>
            {rules.length > 0 && (
              <p className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-700">
                {rules.map((r) => `${r.column.toLowerCase()} ${r.relation.toLowerCase().replace(/_/g, " ")} "${r.condition}"`).join(" and ")}
              </p>
            )}
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {products.map((p) => (
                <li key={p.numericId}>
                  <Link href={`/admin/products/${p.numericId}`} className="flex items-center gap-2 rounded px-2 py-1 text-sm text-slate-700 hover:bg-slate-50">
                    <span className="flex-1 truncate">{p.title}</span>
                    {p.status !== "ACTIVE" && <span className="text-[10px] text-slate-400">{p.status.toLowerCase()}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
          <section className="rounded-xl border border-rose-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-rose-700">Delete collection</h2>
            <p className="mt-1 text-xs text-slate-500">Products stay; only the group and its page are removed. Add a redirect for the old address.</p>
            {confirmDel ? (
              <div className="mt-3 flex gap-2">
                <button onClick={remove} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-rose-700">Yes, delete</button>
                <button onClick={() => setConfirmDel(false)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Keep it</button>
              </div>
            ) : (
              <button onClick={() => setConfirmDel(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"><Trash2 size={14} /> Delete</button>
            )}
          </section>
        </div>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} message={message} />
    </div>
  );
}

import type { SectionProps } from "../index";
import { orderedBlocks } from "@/lib/theme/store";
import { str } from "@/lib/theme/settings";
import { FaqItem } from "@/components/ui/FaqItem";
import { metafieldTag, type MetaObject } from "@/lib/data/metafields";
import { getContentItems } from "@/lib/data/site-config";

export type FaqEntry = { question: string; answer: string };

/**
 * sections/faq.liquid — on product templates the product's `custom.product_faq`
 * metaobjects win; otherwise `faq_item` metaobjects from Admin, falling back to
 * the section's faq-item blocks.
 */
export default async function Faq({ section, ctx }: SectionProps) {
  const s = section.settings;
  const mf = ctx?.product?.metafields["custom.product_faq"];
  const rawAdminFaqs = ctx?.product?.metafields["vape.faqs"];
  const adminFaqs: FaqEntry[] = Array.isArray(rawAdminFaqs)
    ? (rawAdminFaqs as { question?: unknown; answer?: unknown; position?: unknown }[])
        .filter((f) => f && typeof f === "object" && String(f.question ?? "").trim() && String(f.answer ?? "").trim())
        .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0))
        .map((f) => ({ question: String(f.question).trim(), answer: String(f.answer).trim() }))
    : [];
  const customFaq: FaqEntry[] = Array.isArray(mf) ? (mf as MetaObject[]).map((m) => ({ question: String(m.fields.question ?? ""), answer: metafieldTag(m.fields.answer) })) : [];
  const productFaq: FaqEntry[] = customFaq.length ? customFaq : adminFaqs;
  const dbFaq = productFaq.length ? [] : await getContentItems("faq_item").catch(() => []);
  const items: FaqEntry[] = productFaq.length
    ? productFaq
    : dbFaq.length
      ? dbFaq.map((m) => ({ question: m.fields.question || "", answer: m.fields.answer || "" }))
      : orderedBlocks(section)
          .filter((b) => b.type === "faq-item")
          .map((b) => ({ question: str(b.settings, "question"), answer: str(b.settings, "answer") }));
  return (
    <section id="faq" className="py-12 sm:py-16 lg:py-24 border-b border-zinc-200 bg-white">
      <div className="max-w-3xl mx-auto px-6 text-left">
        <div className="space-y-3 mb-8 sm:mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{str(s, "eyebrow")}</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
        </div>
        <div className="space-y-4">
          {items.map((it, i) => (
            <FaqItem key={i} question={it.question} answer={it.answer} />
          ))}
        </div>
      </div>
    </section>
  );
}

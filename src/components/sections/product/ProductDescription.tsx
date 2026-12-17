import type { SectionProps } from "../index";
import { tidyHtml } from "@/lib/tidy-html";
import { orderedBlocks } from "@/lib/theme/store";
import { str, bool } from "@/lib/theme/settings";
import { getT } from "@/lib/theme/i18n";
import { metafieldTag, type MetaObject, type MfImage } from "@/lib/data/metafields";
import { ReadMore } from "@/components/ui/ReadMore";
import { getSiteSettings } from "@/lib/data/site-config";
import { FeatureCard, type FeatureCardProps } from "./FeatureCard";
import { DescTabsControl } from "./DescTabsControl";
import { FaqItem } from "@/components/ui/FaqItem";

const TAB = "j1-desc-tab px-6 py-3.5 text-[11px] sm:text-xs font-black uppercase tracking-widest rounded-xl border transition-all duration-300 cursor-pointer bg-zinc-50 text-zinc-500 border-zinc-200 hover:border-zinc-300";
const FADE = "absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent sm:hidden";
const MORE_BTN = "sm:hidden mt-3 text-sm font-bold text-brand cursor-pointer";

const fieldStr = (v: unknown) => (v == null ? "" : String(v));

/** feature_card metaobject → snippet params (rich text fields rendered like `metafield_tag`). */
function cardFromMetaobject(m: MetaObject): FeatureCardProps {
  const f = m.fields;
  const img = f.image && typeof f.image === "object" ? (f.image as MfImage) : null;
  return {
    eyebrow: fieldStr(f.eyebrow),
    headingTop: fieldStr(f.heading_top),
    headingAccent: fieldStr(f.heading_accent),
    headingTag: fieldStr(f.header_tag),
    gradient: fieldStr(f.gradient),
    body: metafieldTag(f.body),
    flip: f.flip === true,
    image: img,
    fallbackAsset: fieldStr(f.fallback_asset),
    extrasStyle: fieldStr(f.extras_style),
    extras: metafieldTag(f.extras),
  };
}

/** sections/juul1-product-description.liquid (Description / Shipping tabs) */
export default async function ProductDescription({ section, ctx }: SectionProps) {
  const s = section.settings;
  const product = ctx?.product;
  const [t, siteSettings] = await Promise.all([getT(), getSiteSettings()]);
  const more = t("general.read_more");
  const less = t("general.read_less");
  const adminShipping = siteSettings.productPage?.shippingText?.trim();
  const adminShippingHtml = siteSettings.productPage?.shippingTabHtml?.trim();
  const adminReturn = siteSettings.productPage?.returnText?.trim();
  const minOrder = Number(siteSettings.checkout?.minOrderAmount) || 85;
  const freeDelivery = Number(siteSettings.checkout?.freeShippingThreshold) || 300;
  const deliveryFee = Number(siteSettings.checkout?.deliveryFee) || 30;
  const remoteExtra = 35;
  const remoteTotal = deliveryFee + remoteExtra;
  const rawAdminCards = product?.metafields["vape.feature_cards"];
  const adminCards: (FeatureCardProps & { key: string })[] = Array.isArray(rawAdminCards)
    ? (rawAdminCards as Record<string, unknown>[])
        .filter((c) => c && typeof c === "object")
        .map((c, idx) => ({
          key: `admin-fc-${idx}`,
          eyebrow: fieldStr(c.eyebrow),
          headingTop: fieldStr(c.headingTop),
          headingAccent: fieldStr(c.headingAccent),
          headingTag: fieldStr(c.headingTag || "h2"),
          gradient: fieldStr(c.gradient || "orange"),
          body: fieldStr(c.body),
          flip: Boolean(c.flip),
          image: fieldStr(c.imageUrl) ? { url: fieldStr(c.imageUrl) } : null,
          fallbackAsset: "",
          extrasStyle: fieldStr(c.extrasStyle || "checklist"),
          extras: fieldStr(c.extras),
        }))
    : [];
  const metaCards = Array.isArray(product?.metafields["custom.product_featured_card"]) ? (product!.metafields["custom.product_featured_card"] as MetaObject[]) : [];
  const cards: (FeatureCardProps & { key: string })[] = adminCards.length
    ? adminCards
    : metaCards.length
      ? metaCards.map((m) => ({ key: m.id, ...cardFromMetaobject(m) }))
      : orderedBlocks(section).map((b) => ({
        key: b.id,
        eyebrow: str(b.settings, "eyebrow"),
        headingTop: str(b.settings, "heading_top"),
        headingAccent: str(b.settings, "heading_accent"),
        headingTag: str(b.settings, "heading_tag"),
        gradient: str(b.settings, "gradient"),
        body: str(b.settings, "body"),
        flip: bool(b.settings, "flip"),
        image: str(b.settings, "image") ? { url: str(b.settings, "image") } : null,
        fallbackAsset: str(b.settings, "fallback_asset"),
        extrasStyle: str(b.settings, "extras_style"),
        extras: str(b.settings, "extras"),
      }));
  const description = product?.descriptionHtml ?? "";
  const rawFaqs = product?.metafields["vape.faqs"];
  const productFaqs: { question: string; answer: string }[] = Array.isArray(rawFaqs)
    ? (rawFaqs as { question?: unknown; answer?: unknown; position?: unknown }[])
        .filter((f) => f && typeof f === "object" && String(f.question ?? "").trim() && String(f.answer ?? "").trim())
        .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0))
        .map((f) => ({ question: String(f.question).trim(), answer: String(f.answer).trim() }))
    : [];

  return (
    <section id="description" className="py-14 md:py-20 border-t border-zinc-200 bg-zinc-50 text-zinc-900 text-left" data-j1-richdesc>
      <DescTabsControl />
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-10">
            <button type="button" data-j1-tab="description" className={TAB.replace("j1-desc-tab ", "j1-desc-tab is-active ")}>{str(s, "tab_1_label")}</button>
            <button type="button" data-j1-tab="shipping" className={TAB}>{str(s, "tab_2_label")}</button>
          </div>

          <div data-j1-panel="description" className="space-y-8 lg:space-y-10">
            <div className="rounded-[2rem] border border-zinc-200 bg-white px-5 py-8 sm:p-8 lg:p-12 space-y-10">
              {description.trim() ? (
                <div data-j1-readmore>
                  <ReadMore contentClass="j1-desc-rte vp-prose relative overflow-hidden max-h-56 sm:max-h-none text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600 space-y-4 text-center sm:text-left" html={tidyHtml(description)} moreLabel={more} lessLabel={less} fadeClass={FADE} buttonClass={MORE_BTN} />
                </div>
              ) : (
                <>
                  <div className="space-y-4 text-center sm:text-left">
                    <h2 className="text-2xl sm:text-3xl font-black text-brand-dark">{str(s, "overview_heading")}</h2>
                    <div data-j1-readmore>
                      <ReadMore contentClass="relative overflow-hidden max-h-56 sm:max-h-none text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600 space-y-4" html={str(s, "overview_body")} moreLabel={more} lessLabel={less} fadeClass={FADE} buttonClass={MORE_BTN} />
                    </div>
                  </div>
                  {str(s, "overview_2_heading") && (
                    <div className="space-y-4 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start">
                        <div className="w-1 h-6 sm:h-7 bg-brand rounded-full mr-3"></div>
                        <h3 className="text-lg sm:text-xl font-black text-brand-dark">{str(s, "overview_2_heading")}</h3>
                      </div>
                      <div data-j1-readmore>
                        <ReadMore contentClass="relative overflow-hidden max-h-56 sm:max-h-none text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600 space-y-4" html={str(s, "overview_2_body")} moreLabel={more} lessLabel={less} fadeClass={FADE} buttonClass={MORE_BTN} />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {cards.map(({ key, ...c }) => (
              <FeatureCard key={key} {...c} />
            ))}

            {str(s, "bottom_heading") && (
              <div className="rounded-[2rem] border border-zinc-200 bg-white px-5 py-8 sm:p-8 lg:p-12 space-y-4 text-center sm:text-left">
                <h3 className="text-2xl sm:text-3xl font-black text-zinc-950">{str(s, "bottom_heading")}</h3>
                <div className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600" dangerouslySetInnerHTML={{ __html: str(s, "bottom_body") }} />
              </div>
            )}

            {productFaqs.length > 0 && (
              <div id="product-faq" className="rounded-[2rem] border border-zinc-200 bg-white px-5 py-8 sm:p-8 lg:p-12 space-y-6">
                <div className="space-y-1.5 text-left">
                  <span className="text-[11px] font-black uppercase tracking-widest text-brand">Questions &amp; Answers</span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">
                    {product?.title ? `${product.title} — Frequently Asked Questions` : "Frequently Asked Questions"}
                  </h2>
                </div>
                <div className="space-y-3">
                  {productFaqs.map((f, idx) => (
                    <FaqItem key={idx} question={f.question} answer={f.answer} />
                  ))}
                </div>
              </div>
            )}
          </div>

      <div data-j1-panel="shipping" className="rounded-[2rem] border border-zinc-200 bg-white px-5 py-8 sm:p-8 lg:p-12 space-y-10" hidden>
        {(adminShipping || adminReturn) && (
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-5 space-y-2">
            {adminShipping && <p className="text-sm font-semibold text-zinc-900">{adminShipping}</p>}
            {adminReturn && <p className="text-xs font-medium text-zinc-600">{adminReturn}</p>}
          </div>
        )}
        {adminShippingHtml ? (
          <div className="prose prose-sm max-w-none text-zinc-700" dangerouslySetInnerHTML={{ __html: tidyHtml(adminShippingHtml) }} />
        ) : (
        <>
        <div className="space-y-6">
          <h3 className="text-2xl sm:text-3xl font-black text-zinc-900">Shipping &amp; Delivery Information</h3>
          <p className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600">
            We want you to have a smooth vaping experience from the moment you place an order to the moment it arrives at your door. Here is everything you need to know about how we deliver across the UAE.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black text-zinc-900">Service Area</h4>
          <p className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600">
            We deliver anywhere across the UAE.<br /><br />
            <strong>Important note:</strong> We are unable to ship internationally due to customs and international shipping regulations.<br /><br />
            Minimum order is AED {minOrder}.<br />
            Free Delivery is available from AED {freeDelivery}. Spend AED {freeDelivery} or more and delivery is completely free.<br />
            Orders below AED {freeDelivery} have a flat AED {deliveryFee} delivery charge.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black text-zinc-900">Dubai and Sharjah Delivery</h4>
          <p className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600">
            We know how important it is to get your order quickly. That is why we have made our Dubai and Sharjah delivery as fast and convenient as possible.<br /><br />
            <strong>Free Delivery:</strong> Free Delivery is available from AED {freeDelivery}.<br />
            <strong>Delivery Charges:</strong> Orders below AED {freeDelivery} carry a flat AED {deliveryFee} delivery fee.<br />
            <strong>Same Day Delivery:</strong> Place your order before 9:00 PM and we will have it at your doorstep the very same day.<br />
            <strong>Next Day Delivery:</strong> Ordered after 9:00 PM? Your order will be on its way the following morning.<br /><br />
            We deliver 7 days a week across Dubai and Sharjah.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black text-zinc-900">Outside Dubai and Sharjah</h4>
          <p className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600">
            We also deliver to all other Emirates across the UAE.<br /><br />
            <strong>Delivery time:</strong><br />
            &bull; Service Days: Deliveries run 6 days a week. We are closed on Sundays.<br />
            &bull; Same Day Delivery: Orders placed before 2:00 PM will be delivered the same day.<br />
            &bull; Next Day Delivery: Orders placed after 2:00 PM will be delivered the following day.<br />
            &bull; Note: Orders placed after 2:00 PM on Saturday will be delivered on Monday.<br /><br />
            <strong>Delivery charges and Payment:</strong><br />
            &bull; Cash on delivery only: Card payment is not available for deliveries outside Dubai and Sharjah.<br />
            &bull; Free Delivery: Orders of AED {freeDelivery} and above qualify for free delivery.<br />
            &bull; Delivery Charge: Orders under AED {freeDelivery} carry a delivery charge of AED {deliveryFee}.<br />
            &bull; Minimum Order: A minimum order of AED {minOrder} is required.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black text-zinc-900">Outside City Areas</h4>
          <p className="text-[13px] sm:text-sm leading-relaxed font-medium text-zinc-600">
            For remote areas further from city centres:<br /><br />
            <strong>Delivery Time:</strong> Delivery within 2 working days. We are closed on Sundays.<br />
            <strong>Charges:</strong> Remote areas carry an additional charge of AED {remoteExtra}.<br />
            <strong>Note:</strong> Orders of AED {freeDelivery}+ receive an AED {deliveryFee} discount (AED {remoteExtra} applies).
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black mb-4 text-zinc-900">Quick Delivery Summary</h4>
          <div className="relative">
          <div className="overflow-x-auto rounded-lg">
          <table className="min-w-full text-left text-sm text-zinc-700">
            <thead className="text-xs uppercase bg-zinc-100 text-zinc-600">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg">Area</th>
                <th className="px-4 py-3">Delivery Time</th>
                <th className="px-4 py-3">Minimum Order</th>
                <th className="px-4 py-3">Free Delivery</th>
                <th className="px-4 py-3 rounded-tr-lg">Delivery Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60">
              <tr>
                <td className="px-4 py-3 font-medium">Dubai and Sharjah</td>
                <td className="px-4 py-3">Same day or next morning</td>
                <td className="px-4 py-3">AED {minOrder}</td>
                <td className="px-4 py-3">AED {freeDelivery} and above</td>
                <td className="px-4 py-3">AED {deliveryFee}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Outside Dubai and Sharjah</td>
                <td className="px-4 py-3">Same day or next day</td>
                <td className="px-4 py-3">AED {minOrder}</td>
                <td className="px-4 py-3">AED {freeDelivery} and above</td>
                <td className="px-4 py-3">AED {deliveryFee}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Outside city areas</td>
                <td className="px-4 py-3">Within 2 working days</td>
                <td className="px-4 py-3">AED {minOrder}</td>
                <td className="px-4 py-3">AED {freeDelivery}+ get AED {deliveryFee} discount</td>
                <td className="px-4 py-3">AED {remoteTotal}</td>
              </tr>
            </tbody>
          </table>
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent sm:hidden" aria-hidden="true"></div>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-xl font-black text-zinc-900">Terms And Conditions</h4>
          <ul className="text-[13px] sm:text-sm leading-relaxed font-medium list-disc pl-5 space-y-2 text-zinc-600">
            <li>You must be 21 years or older to place and receive an order. Please have your Emirates ID or Passport ready on delivery.</li>
            <li>Payment can be made by cash or card at delivery (cash only outside Dubai &amp; Sharjah).</li>
            <li>If you need to update your delivery address, contact us on WhatsApp before dispatch.</li>
          </ul>
        </div>
        </>
        )}
      </div>
        </div>
      </div>
    </section>
  );
}

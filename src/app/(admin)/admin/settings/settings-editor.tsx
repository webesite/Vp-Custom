"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { SETTING_GROUPS, SettingsNav } from "../_components/settings-nav";
import { Field, ImageInput, ListEditor, SaveBar, Section, StringList, Toggle, inputCls, useDirty, useSaver } from "../_components/kit";
import { syncAction } from "../actions/settings";
import { saveSettingsTabAction } from "./actions";

type S = any;
type Opt = { value: string; label: string };

export function SettingsEditor({
  tab,
  settings,
  shop,
  money,
  checkout,
  collections,
  tracked,
}: {
  tab: string;
  settings: S;
  shop: { name: string; homeTitle: string; description: string; currency: string; email: string; phone: string };
  money: { money: string; moneyWithCurrency: string };
  checkout: { shippingFee?: number; freeShippingOver?: number; minOrder?: number };
  collections: Opt[];
  tracked: boolean;
}) {
  const t = SETTING_GROUPS.some((g) => g.key === tab && !g.href) ? tab : "store";
  const g = SETTING_GROUPS.find((x) => x.key === t)!;
  const Icon = g.icon;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="min-w-0">
        <SettingsNav active={t} />
      </aside>
      <div className="min-w-0">
        <div className="vm-hero mb-5 flex items-center gap-4 px-5 py-5">
          <span className={`vm-hero-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl ${g.tone}`}>
            <Icon size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-800">{g.label}</h1>
            <p className="text-sm text-slate-500">{g.desc}. Empty fields keep the website&apos;s built-in default.</p>
          </div>
        </div>
        {t === "store" && <StoreTab s={settings} shop={shop} money={money} />}
        {t === "inventory" && <InventoryTab tracked={tracked} />}
        {t === "theme" && <ThemeTab s={settings} />}
        {t === "home" && <HomeTab s={settings.home || {}} collections={collections} />}
        {t === "checkout" && <CheckoutTab s={settings.checkout || {}} checkout={checkout} />}
        {t === "product" && <ProductTab s={settings.productPage || {}} />}
        {t === "collection" && <CollectionTab s={settings.collectionPage || {}} />}
        {t === "blog" && <BlogTab s={settings.blog || {}} />}
        {t === "info" && <InfoTab s={settings.pages || {}} />}
      </div>
    </div>
  );
}

/** Shared state/save wiring for one settings tab. */
function useTab<T>(initial: T, saveKey: string, toPayload: (v: T) => Record<string, unknown> = (v) => v as any) {
  const [v, setV] = useState<T>(initial);
  const { dirty, reset } = useDirty(v);
  const { saving, message, run } = useSaver();
  const bar = <SaveBar dirty={dirty} saving={saving} message={message} onSave={() => run(() => saveSettingsTabAction(saveKey, toPayload(v)), reset)} />;
  return { v, setV, bar };
}

const numStr = (n: unknown) => (n ? String(n) : "");

/* ---------------- Store ---------------- */
function StoreTab({
  s,
  shop,
  money,
}: {
  s: S;
  shop: { name: string; homeTitle: string; description: string; currency: string; email: string; phone: string };
  money: { money: string; moneyWithCurrency: string };
}) {
  const { v, setV, bar } = useTab(
    {
      name: shop.name || "",
      homeTitle: shop.homeTitle || "",
      description: shop.description || "",
      email: shop.email || "",
      phone: s.phone || shop.phone || "",
      currency: shop.currency || "AED",
      money: money.money || "AED {{amount}}",
      moneyWithCurrency: money.moneyWithCurrency || "AED {{amount}}",
      announcements: (s.announcements || []) as string[],
      footerText: s.footerText || "",
    },
    "settings"
  );
  return (
    <div className="space-y-5">
      <Section title="Store details">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Store name">
            <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Store email">
            <input type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Homepage title" className="sm:col-span-2">
            <input value={v.homeTitle} onChange={(e) => setV({ ...v, homeTitle: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Homepage meta description" className="sm:col-span-2">
            <textarea rows={2} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Currency code">
            <input value={v.currency} maxLength={3} onChange={(e) => setV({ ...v, currency: e.target.value.toUpperCase() })} className={inputCls} />
          </Field>
          <Field label="Phone / WhatsApp">
            <input value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Money format">
            <input value={v.money} onChange={(e) => setV({ ...v, money: e.target.value })} className={`${inputCls} font-mono text-xs`} />
          </Field>
          <Field label="Money format with currency">
            <input value={v.moneyWithCurrency} onChange={(e) => setV({ ...v, moneyWithCurrency: e.target.value })} className={`${inputCls} font-mono text-xs`} />
          </Field>
        </div>
      </Section>
      <Section title="Announcement bar" desc="The rotating messages at the very top of the website.">
        <StringList values={v.announcements} onChange={(a) => setV({ ...v, announcements: a })} placeholder="Type a message, press Enter" />
      </Section>
      <Section title="Footer">
        <Field label="Footer text">
          <textarea rows={2} value={v.footerText} onChange={(e) => setV({ ...v, footerText: e.target.value })} className={inputCls} />
        </Field>
      </Section>
      <Section title="Clear site cache" desc="Rebuild cached storefront pages on the next visit.">
        <div className="flex flex-wrap gap-2">
          {(["all", "theme", "products", "collections", "metaobjects", "menus", "blogs", "shop", "redirects"] as const).map((sc) => (
            <form key={sc} action={syncAction}>
              <input type="hidden" name="scope" value={sc} />
              <button
                type="submit"
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  sc === "all" ? "bg-emerald-700 text-white hover:bg-emerald-800" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {sc === "all" ? "Clear everything" : sc}
              </button>
            </form>
          ))}
        </div>
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Theme ---------------- */
function ThemeTab({ s }: { s: S }) {
  const th = s.theme || {};
  const initial = {
    searchPlaceholder: th.searchPlaceholder || "",
    newsletterText: th.newsletterText || "",
    topbarLinks: (th.topbarLinks || []) as { label: string; url: string }[],
    footerLinks: ((th.footerLinks || []) as { title: string; links: { label: string; url: string }[] }[]).map((g) => ({
      title: g.title || "",
      linksText: (g.links || []).map((l) => `${l.label} | ${l.url}`).join("\n"),
    })),
    megaBanner: { title: "", subtitle: "", badge: "", href: "", ...(th.megaBanner || {}) },
    preset: th.colors?.preset || "emerald",
    headingFont: th.fonts?.heading || "playfair",
    bodyFont: th.fonts?.body || "system",
    logoUrl: s.logoUrl || "",
  };
  const { v, setV, bar } = useTab(initial, "theme.save", (x) => ({
    searchPlaceholder: x.searchPlaceholder,
    newsletterText: x.newsletterText,
    topbarLinks: x.topbarLinks,
    footerLinks: x.footerLinks.map((g) => ({
      title: g.title,
      links: g.linksText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const [label, url] = l.split("|").map((p) => p.trim());
          return { label: label || "", url: url || "/" };
        }),
    })),
    megaBanner: x.megaBanner,
    colors: { preset: x.preset },
    fonts: { heading: x.headingFont, body: x.bodyFont },
    ...(x.logoUrl && x.logoUrl !== initial.logoUrl ? { logoUrl: x.logoUrl } : {}),
  }));
  const PRESETS = [
    { id: "emerald", label: "Emerald & Gold", dot: "#064e3b" },
    { id: "sapphire", label: "Sapphire Night", dot: "#1e3a8a" },
    { id: "ruby", label: "Ruby Noir", dot: "#881337" },
  ];
  return (
    <div className="space-y-5">
      <Section title="Brand">
        <div className="space-y-4">
          <Field label="Logo">
            <ImageInput value={v.logoUrl} onChange={(u) => setV({ ...v, logoUrl: u })} />
          </Field>
          <Field label="Colour theme">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setV({ ...v, preset: p.id })}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ${
                    v.preset === p.id ? "bg-emerald-50 font-semibold text-emerald-800 ring-emerald-400" : "bg-white text-slate-600 ring-slate-200"
                  }`}
                >
                  <span className="h-4 w-4 rounded-full" style={{ background: p.dot }} /> {p.label}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Heading font">
              <select value={v.headingFont} onChange={(e) => setV({ ...v, headingFont: e.target.value })} className={inputCls}>
                <option value="playfair">Playfair Display</option>
                <option value="cinzel">Cinzel</option>
                <option value="outfit">Outfit</option>
              </select>
            </Field>
            <Field label="Body font">
              <select value={v.bodyFont} onChange={(e) => setV({ ...v, bodyFont: e.target.value })} className={inputCls}>
                <option value="system">System default</option>
                <option value="inter">Inter</option>
                <option value="outfit">Outfit</option>
                <option value="poppins">Poppins</option>
              </select>
            </Field>
          </div>
        </div>
      </Section>
      <Section title="Header">
        <div className="space-y-4">
          <Field label="Search box placeholder">
            <input value={v.searchPlaceholder} onChange={(e) => setV({ ...v, searchPlaceholder: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Top bar links">
            <ListEditor
              items={v.topbarLinks}
              onChange={(x) => setV({ ...v, topbarLinks: x })}
              addLabel="Add link"
              newItem={() => ({ label: "", url: "/" })}
              itemLabel={(x) => x.label || "Link"}
              fields={[
                { key: "label", label: "Label" },
                { key: "url", label: "Link" },
              ]}
            />
          </Field>
        </div>
      </Section>
      <Section title="Mega menu banner">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(["badge", "title", "subtitle", "href"] as const).map((k) => (
            <Field key={k} label={k === "href" ? "Link" : k[0].toUpperCase() + k.slice(1)}>
              <input value={v.megaBanner[k] || ""} onChange={(e) => setV({ ...v, megaBanner: { ...v.megaBanner, [k]: e.target.value } })} className={inputCls} />
            </Field>
          ))}
        </div>
      </Section>
      <Section title="Footer">
        <div className="space-y-4">
          <Field label="Newsletter text">
            <input value={v.newsletterText} onChange={(e) => setV({ ...v, newsletterText: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Footer link columns" hint="One link per line as: Label | /url">
            <ListEditor
              items={v.footerLinks}
              onChange={(x) => setV({ ...v, footerLinks: x })}
              addLabel="Add column"
              newItem={() => ({ title: "", linksText: "" })}
              itemLabel={(x) => x.title || "Column"}
              fields={[
                { key: "title", label: "Column title", wide: true },
                { key: "linksText", label: "Links", type: "textarea" },
              ]}
            />
          </Field>
        </div>
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Home ---------------- */
const HOME_SECTIONS = [
  ["hero", "Hero slider"],
  ["banners", "Promo banners"],
  ["categories", "Shop by category"],
  ["features", "Features strip"],
  ["brand", "Featured brand (TEREA / JUUL)"],
  ["flavors", "Flavours dial"],
  ["faq", "FAQ"],
  ["trust", "Trust & reviews"],
  ["blog", "Blog carousel"],
];

function HomeTab({ s, collections }: { s: S; collections: Opt[] }) {
  const order: string[] = s.sectionOrder?.length ? [...s.sectionOrder] : HOME_SECTIONS.map(([k]) => k);
  for (const [k] of HOME_SECTIONS) if (!order.includes(k)) order.push(k);
  const { v, setV, bar } = useTab(
    {
      promoBanners: (s.promoBanners || []) as any[],
      categoryTiles: (s.categoryTiles || []) as any[],
      features: (s.features || []) as any[],
      customers: numStr(s.trustStats?.customers),
      reviews: numStr(s.trustStats?.reviews),
      sectionVisibility: (s.sectionVisibility || {}) as Record<string, boolean>,
      sectionOrder: order,
    },
    "home.save",
    (x) => ({
      promoBanners: x.promoBanners,
      categoryTiles: x.categoryTiles,
      features: x.features,
      trustStats: { customers: parseInt(x.customers, 10) || 0, reviews: parseInt(x.reviews, 10) || 0 },
      sectionVisibility: x.sectionVisibility,
      sectionOrder: x.sectionOrder,
    })
  );
  const label = (k: string) => HOME_SECTIONS.find(([id]) => id === k)?.[1] || k;
  const move = (i: number, d: number) => {
    const n = [...v.sectionOrder];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    setV({ ...v, sectionOrder: n });
  };
  return (
    <div className="space-y-5">
      <Section title="Sections on the homepage" desc="Order and on/off. Content of each block is under Website.">
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {v.sectionOrder.map((k, i) => (
            <li key={k} className="flex items-center gap-3 px-3 py-2">
              <span className="flex-1 text-sm text-slate-700">{label(k)}</span>
              <Toggle checked={v.sectionVisibility[k] !== false} onChange={(on) => setV({ ...v, sectionVisibility: { ...v.sectionVisibility, [k]: on } })} />
              <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                <ArrowUp size={14} />
              </button>
              <button onClick={() => move(i, 1)} disabled={i === v.sectionOrder.length - 1} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                <ArrowDown size={14} />
              </button>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Promo banners">
        <ListEditor
          items={v.promoBanners}
          onChange={(x) => setV({ ...v, promoBanners: x })}
          addLabel="Add banner"
          newItem={() => ({ eyebrow: "", title: "", desc: "", buttonText: "", buttonLink: "", image: "" })}
          itemLabel={(x) => x.title || "Banner"}
          fields={[
            { key: "image", label: "Image", type: "image" },
            { key: "eyebrow", label: "Small text" },
            { key: "title", label: "Title" },
            { key: "desc", label: "Description", type: "textarea" },
            { key: "buttonText", label: "Button" },
            { key: "buttonLink", label: "Button link" },
          ]}
        />
      </Section>
      <Section title="Shop by category tiles">
        <ListEditor
          items={v.categoryTiles}
          onChange={(x) => setV({ ...v, categoryTiles: x })}
          addLabel="Add tile"
          newItem={() => ({ title: "", subtitle: "", collection: "", tag: "", color: "" })}
          itemLabel={(x) => x.title || "Tile"}
          fields={[
            { key: "title", label: "Title" },
            { key: "subtitle", label: "Subtitle" },
            { key: "collection", label: "Collection", type: "select", options: collections },
            { key: "tag", label: "Tag" },
            { key: "color", label: "Gradient (CSS classes)", wide: true },
          ]}
        />
      </Section>
      <Section title="Features strip">
        <ListEditor
          items={v.features}
          onChange={(x) => setV({ ...v, features: x })}
          addLabel="Add feature"
          newItem={() => ({ icon: "Truck", title: "", desc: "" })}
          itemLabel={(x) => x.title || "Feature"}
          fields={[
            { key: "icon", label: "Icon name (e.g. Truck, Headset)" },
            { key: "title", label: "Title" },
            { key: "desc", label: "Description", type: "textarea" },
          ]}
        />
      </Section>
      <Section title="Trust numbers" desc="0 or empty = use the website default.">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Happy customers">
            <input inputMode="numeric" value={v.customers} onChange={(e) => setV({ ...v, customers: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Reviews">
            <input inputMode="numeric" value={v.reviews} onChange={(e) => setV({ ...v, reviews: e.target.value })} className={inputCls} />
          </Field>
        </div>
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Checkout ---------------- */
function CheckoutTab({ s, checkout }: { s: S; checkout: { shippingFee?: number; freeShippingOver?: number; minOrder?: number } }) {
  const { v, setV, bar } = useTab(
    {
      freeShippingThreshold: numStr(s.freeShippingThreshold ?? checkout.freeShippingOver),
      deliveryFee: numStr(s.deliveryFee ?? checkout.shippingFee),
      minOrderAmount: numStr(s.minOrderAmount ?? checkout.minOrder),
      vatNote: s.vatNote || "",
      cityPromises: (s.cityPromises || []) as any[],
      paymentLabels: (s.paymentLabels || []) as any[],
      heading: s.heading || "",
      buttonLabel: s.buttonLabel || "",
      confirmNote: s.confirmNote || "",
      helpWhatsapp: s.helpWhatsapp || "",
      trustPoints: (s.trustPoints || []) as string[],
    },
    "checkout.save"
  );
  return (
    <div className="space-y-5">
      <Section title="Checkout page text" desc="Empty = built-in default.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Page heading">
            <input value={v.heading} onChange={(e) => setV({ ...v, heading: e.target.value })} placeholder="Checkout" className={inputCls} />
          </Field>
          <Field label="Order button">
            <input value={v.buttonLabel} onChange={(e) => setV({ ...v, buttonLabel: e.target.value })} placeholder="Place order" className={inputCls} />
          </Field>
          <Field label="Note under the order button" className="sm:col-span-2">
            <input value={v.confirmNote} onChange={(e) => setV({ ...v, confirmNote: e.target.value })} placeholder="We'll WhatsApp you to confirm before dispatch. Pay cash or card on delivery." className={inputCls} />
          </Field>
          <Field label="Help WhatsApp number" hint="With country code, e.g. 971501234567. Empty = store phone.">
            <input value={v.helpWhatsapp} onChange={(e) => setV({ ...v, helpWhatsapp: e.target.value })} className={inputCls} />
          </Field>
        </div>
      </Section>
      <Section title="Trust points beside the order summary">
        <StringList values={v.trustPoints} onChange={(x) => setV({ ...v, trustPoints: x })} placeholder="e.g. 100% authentic, press Enter" />
      </Section>
      <Section title="Delivery" desc="Empty = website default (free above AED 350, otherwise AED 25).">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Free delivery above (AED)">
            <input inputMode="decimal" value={v.freeShippingThreshold} onChange={(e) => setV({ ...v, freeShippingThreshold: e.target.value })} placeholder="350" className={inputCls} />
          </Field>
          <Field label="Delivery fee (AED)">
            <input inputMode="decimal" value={v.deliveryFee} onChange={(e) => setV({ ...v, deliveryFee: e.target.value })} placeholder="25" className={inputCls} />
          </Field>
          <Field label="Minimum order (AED)" hint="Cart total needed before the customer can order. Empty or 0 = no minimum.">
            <input inputMode="decimal" value={v.minOrderAmount} onChange={(e) => setV({ ...v, minOrderAmount: e.target.value })} placeholder="0" className={inputCls} />
          </Field>
          <Field label="VAT note" className="sm:col-span-2">
            <input value={v.vatNote} onChange={(e) => setV({ ...v, vatNote: e.target.value })} placeholder="Prices include 5% VAT" className={inputCls} />
          </Field>
        </div>
      </Section>
      <Section title="Delivery promise per city">
        <ListEditor
          items={v.cityPromises}
          onChange={(x) => setV({ ...v, cityPromises: x })}
          addLabel="Add city"
          newItem={() => ({ city: "", promise: "" })}
          itemLabel={(x) => x.city || "City"}
          fields={[
            { key: "city", label: "City" },
            { key: "promise", label: "Promise", placeholder: "Same-day before 9pm" },
          ]}
        />
      </Section>
      <Section title="Payment labels">
        <ListEditor
          items={v.paymentLabels}
          onChange={(x) => setV({ ...v, paymentLabels: x })}
          addLabel="Add label"
          newItem={() => ({ key: "cod", label: "" })}
          itemLabel={(x) => x.label || x.key}
          fields={[
            { key: "key", label: "Key", placeholder: "cod" },
            { key: "label", label: "Label shown" },
          ]}
        />
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Product page ---------------- */
function ProductTab({ s }: { s: S }) {
  const { v, setV, bar } = useTab(
    {
      trustBadges: (s.trustBadges || []) as any[],
      shippingText: s.shippingText || "",
      returnText: s.returnText || "",
      specOrder: (s.specOrder || []) as string[],
      addLabel: s.addLabel || "",
      buyLabel: s.buyLabel || "",
      deliveryNote: s.deliveryNote || "",
      lowStockAt: numStr(s.lowStockAt),
      showWhatsapp: s.showWhatsapp !== false,
      showColour: s.showColour !== false,
      whatsappNumber: s.whatsappNumber || "",
    },
    "productPage.save"
  );
  return (
    <div className="space-y-5">
      <Section title="Buy box" desc="Text next to the price and buttons on every product page.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Add to cart button">
            <input value={v.addLabel} onChange={(e) => setV({ ...v, addLabel: e.target.value })} placeholder="Add to cart" className={inputCls} />
          </Field>
          <Field label="Buy now button">
            <input value={v.buyLabel} onChange={(e) => setV({ ...v, buyLabel: e.target.value })} placeholder="Buy now" className={inputCls} />
          </Field>
          <Field label="Delivery line under the price" hint="Shown in green, e.g. Order before 9pm for same-day delivery in Dubai">
            <input value={v.deliveryNote} onChange={(e) => setV({ ...v, deliveryNote: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Show 'Only X left' at or below" hint="Stock count. Empty = 5. 0 = never show.">
            <input inputMode="numeric" value={v.lowStockAt} onChange={(e) => setV({ ...v, lowStockAt: e.target.value })} placeholder="5" className={inputCls} />
          </Field>
          <Field label="WhatsApp order number" hint="With country code, e.g. 971501234567. Empty = store phone.">
            <input value={v.whatsappNumber} onChange={(e) => setV({ ...v, whatsappNumber: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Colour choice" hint="Off: the colour buttons are hidden and the first in-stock colour is used.">
            <Toggle checked={v.showColour} onChange={(c) => setV({ ...v, showColour: c })} label={v.showColour ? "Shown" : "Hidden"} />
          </Field>
          <Field label="WhatsApp order button">
            <Toggle checked={v.showWhatsapp} onChange={(c) => setV({ ...v, showWhatsapp: c })} label={v.showWhatsapp ? "Shown" : "Hidden"} />
          </Field>
        </div>
      </Section>
      <Section title="Trust badges under the buy button">
        <ListEditor
          items={v.trustBadges}
          onChange={(x) => setV({ ...v, trustBadges: x })}
          addLabel="Add badge"
          newItem={() => ({ icon: "Truck", title: "", sub: "" })}
          itemLabel={(x) => x.title || "Badge"}
          fields={[
            { key: "icon", label: "Icon name" },
            { key: "title", label: "Title" },
            { key: "sub", label: "Subtitle", wide: true },
          ]}
        />
      </Section>
      <Section title="Shipping & returns tab">
        <div className="space-y-3">
          <Field label="Shipping text">
            <textarea rows={4} value={v.shippingText} onChange={(e) => setV({ ...v, shippingText: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Return text">
            <textarea rows={4} value={v.returnText} onChange={(e) => setV({ ...v, returnText: e.target.value })} className={inputCls} />
          </Field>
        </div>
      </Section>
      <Section title="Spec table order" desc="Labels in the order they should appear: Puff Count, Nicotine, E-Liquid, Battery, Charging, Coil, Activation, VG/PG.">
        <StringList values={v.specOrder} onChange={(x) => setV({ ...v, specOrder: x })} placeholder="e.g. Puff Count, press Enter" />
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Collection page ---------------- */
function CollectionTab({ s }: { s: S }) {
  const { v, setV, bar } = useTab(
    {
      itemsPerPage: numStr(s.itemsPerPage),
      compareLimit: numStr(s.compareLimit),
      sortOptions: (s.sortOptions || []) as any[],
      puffBuckets: ((s.puffBuckets || []) as any[]).map((b) => ({ ...b, min: b.min ?? "", max: b.max ?? "" })),
      flavorFamilies: (s.flavorFamilies || []) as any[],
      quizSteps: ((s.quizSteps || []) as any[]).map((q) => (typeof q === "string" ? q : q?.title || "")),
      shopAllHero: { title: "", subtitle: "", image: "", ...(s.shopAllHero || {}) },
      filters: { colour: s.filters?.colour === true, brand: s.filters?.brand !== false, price: s.filters?.price !== false },
    },
    "collectionPage.save",
    (x) => ({
      itemsPerPage: x.itemsPerPage,
      compareLimit: x.compareLimit,
      sortOptions: x.sortOptions,
      puffBuckets: x.puffBuckets.map((b) => ({ ...b, min: b.min === "" ? null : parseInt(String(b.min), 10), max: b.max === "" ? null : parseInt(String(b.max), 10) })),
      flavorFamilies: x.flavorFamilies,
      quizSteps: x.quizSteps.map((t) => ({ title: t })),
      shopAllHero: x.shopAllHero,
      filters: x.filters,
    })
  );
  return (
    <div className="space-y-5">
      <Section title="Category page filters" desc="Flavour, Strength / Nicotine and Quantity filters appear on their own when products have those variant options (Products → variant options). Turn the others on or off here.">
        <div className="flex flex-wrap gap-6">
          <Toggle checked={v.filters.colour} onChange={(c) => setV({ ...v, filters: { ...v.filters, colour: c } })} label="Colour filter" />
          <Toggle checked={v.filters.brand} onChange={(c) => setV({ ...v, filters: { ...v.filters, brand: c } })} label="Brand filter" />
          <Toggle checked={v.filters.price} onChange={(c) => setV({ ...v, filters: { ...v.filters, price: c } })} label="Price filter" />
        </div>
      </Section>
      <Section title="Paging & compare" desc="Empty = default (12 per page, compare 3).">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Products per page">
            <input inputMode="numeric" value={v.itemsPerPage} onChange={(e) => setV({ ...v, itemsPerPage: e.target.value })} placeholder="12" className={inputCls} />
          </Field>
          <Field label="Compare limit">
            <input inputMode="numeric" value={v.compareLimit} onChange={(e) => setV({ ...v, compareLimit: e.target.value })} placeholder="3" className={inputCls} />
          </Field>
        </div>
      </Section>
      <Section title="Shop All page hero">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input value={v.shopAllHero.title} onChange={(e) => setV({ ...v, shopAllHero: { ...v.shopAllHero, title: e.target.value } })} className={inputCls} />
          </Field>
          <Field label="Subtitle">
            <input value={v.shopAllHero.subtitle} onChange={(e) => setV({ ...v, shopAllHero: { ...v.shopAllHero, subtitle: e.target.value } })} className={inputCls} />
          </Field>
          <Field label="Image" className="sm:col-span-2">
            <ImageInput value={v.shopAllHero.image} onChange={(u) => setV({ ...v, shopAllHero: { ...v.shopAllHero, image: u } })} />
          </Field>
        </div>
      </Section>
      <Section title="Sort options" desc="Values: featured, price-asc, price-desc, discount, az. Set a label to rename it; leave the label empty to hide that sort.">
        <ListEditor
          items={v.sortOptions}
          onChange={(x) => setV({ ...v, sortOptions: x })}
          addLabel="Add sort option"
          newItem={() => ({ value: "", label: "" })}
          itemLabel={(x) => x.label || "Option"}
          fields={[
            { key: "value", label: "Value", placeholder: "featured" },
            { key: "label", label: "Label", placeholder: "Featured" },
          ]}
        />
      </Section>
      <Section title="Puff count filter">
        <ListEditor
          items={v.puffBuckets}
          onChange={(x) => setV({ ...v, puffBuckets: x })}
          addLabel="Add range"
          newItem={() => ({ id: "", label: "", min: "", max: "" })}
          itemLabel={(x) => x.label || "Range"}
          fields={[
            { key: "id", label: "ID" },
            { key: "label", label: "Label" },
            { key: "min", label: "Min puffs", type: "number" },
            { key: "max", label: "Max puffs", type: "number" },
          ]}
        />
      </Section>
      <Section title="Flavour families filter">
        <ListEditor
          items={v.flavorFamilies}
          onChange={(x) => setV({ ...v, flavorFamilies: x })}
          addLabel="Add family"
          newItem={() => ({ id: "", name: "", desc: "" })}
          itemLabel={(x) => x.name || "Family"}
          fields={[
            { key: "id", label: "ID", placeholder: "fruit_ice" },
            { key: "name", label: "Name" },
            { key: "desc", label: "Description", type: "textarea" },
          ]}
        />
      </Section>
      <Section title="Flavour quiz steps">
        <StringList values={v.quizSteps} onChange={(x) => setV({ ...v, quizSteps: x })} placeholder="Step title, press Enter" />
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Blog ---------------- */
function BlogTab({ s }: { s: S }) {
  const { v, setV, bar } = useTab(
    {
      categories: (s.categories || []) as string[],
      colors: Object.entries((s.categoryColors || {}) as Record<string, string>).map(([category, cls]) => ({ category, cls })),
    },
    "blogSettings.save",
    (x) => ({ categories: x.categories, categoryColors: Object.fromEntries(x.colors.filter((c) => c.category).map((c) => [c.category, c.cls])) })
  );
  return (
    <div className="space-y-5">
      <Section title="Blog categories">
        <StringList values={v.categories} onChange={(x) => setV({ ...v, categories: x })} placeholder="Category name, press Enter" />
      </Section>
      <Section title="Category badge colours">
        <ListEditor
          items={v.colors}
          onChange={(x) => setV({ ...v, colors: x })}
          addLabel="Add colour"
          newItem={() => ({ category: "", cls: "" })}
          itemLabel={(x) => x.category || "Category"}
          fields={[
            { key: "category", label: "Category" },
            { key: "cls", label: "Colour classes", placeholder: "bg-emerald-100 text-emerald-800" },
          ]}
        />
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Info pages ---------------- */
function InfoTab({ s }: { s: S }) {
  const { v, setV, bar } = useTab(
    {
      aboutValues: (s.aboutValues || []) as any[],
      aboutStats: (s.aboutStats || []) as any[],
      contactCards: (s.contactCards || []) as any[],
      pageHeroSubtitles: { about: "", contact: "", "privacy-policy": "", "terms-conditions": "", ...(s.pageHeroSubtitles || {}) } as Record<string, string>,
    },
    "pages.save"
  );
  return (
    <div className="space-y-5">
      <Section title="Page subtitles (under each page title)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.keys(v.pageHeroSubtitles).map((k) => (
            <Field key={k} label={k}>
              <input value={v.pageHeroSubtitles[k]} onChange={(e) => setV({ ...v, pageHeroSubtitles: { ...v.pageHeroSubtitles, [k]: e.target.value } })} className={inputCls} />
            </Field>
          ))}
        </div>
      </Section>
      <Section title="About page — values">
        <ListEditor
          items={v.aboutValues}
          onChange={(x) => setV({ ...v, aboutValues: x })}
          addLabel="Add value"
          newItem={() => ({ icon: "", title: "", text: "" })}
          itemLabel={(x) => x.title || "Value"}
          fields={[
            { key: "icon", label: "Icon name" },
            { key: "title", label: "Title" },
            { key: "text", label: "Text", type: "textarea" },
          ]}
        />
      </Section>
      <Section title="About page — numbers">
        <ListEditor
          items={v.aboutStats}
          onChange={(x) => setV({ ...v, aboutStats: x })}
          addLabel="Add number"
          newItem={() => ({ icon: "", value: "", label: "" })}
          itemLabel={(x) => x.label || "Number"}
          fields={[
            { key: "icon", label: "Icon name" },
            { key: "value", label: "Value" },
            { key: "label", label: "Label", wide: true },
          ]}
        />
      </Section>
      <Section title="Contact page — cards">
        <ListEditor
          items={v.contactCards}
          onChange={(x) => setV({ ...v, contactCards: x })}
          addLabel="Add card"
          newItem={() => ({ icon: "", title: "", value: "", sub: "", href: "" })}
          itemLabel={(x) => x.title || "Card"}
          fields={[
            { key: "icon", label: "Icon name" },
            { key: "title", label: "Title" },
            { key: "value", label: "Value" },
            { key: "sub", label: "Sub-text" },
            { key: "href", label: "Link", wide: true },
          ]}
        />
      </Section>
      {bar}
    </div>
  );
}

/* ---------------- Inventory ---------------- */
function InventoryTab({ tracked }: { tracked: boolean }) {
  const { v, setV, bar } = useTab({ trackInventory: tracked }, "inventory.save");
  return (
    <div className="space-y-5">
      <Section title="Track inventory" desc="For all products.">
        <div className="space-y-4">
          <Toggle
            checked={v.trackInventory}
            onChange={(x) => setV({ trackInventory: x })}
            label={v.trackInventory ? "On — count stock quantities" : "Off — just in stock / out of stock"}
          />
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className={`rounded-xl border p-4 ${v.trackInventory ? "border-emerald-300 bg-emerald-50/60" : "border-slate-200"}`}>
              <p className="font-semibold text-slate-800">On: count stock</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600">
                <li>Every product version has a quantity (e.g. 25).</li>
                <li>Each order lowers it; cancelled / returned orders put it back.</li>
                <li>At 0 the website shows “sold out”.</li>
              </ul>
            </div>
            <div className={`rounded-xl border p-4 ${!v.trackInventory ? "border-emerald-300 bg-emerald-50/60" : "border-slate-200"}`}>
              <p className="font-semibold text-slate-800">Off: in stock / out of stock</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600">
                <li>No numbers — each product and version has an In stock switch.</li>
                <li>Orders do not change stock.</li>
                <li>Switch it off when something sells out.</li>
              </ul>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Turning counting off keeps every product that has stock in stock. Turning it back on: set the real quantities on the Stock page.
          </p>
        </div>
      </Section>
      {bar}
    </div>
  );
}

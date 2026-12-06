"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { formatMoney } from "@/lib/money-format";
import { prettyMobile, uaeMobile } from "@/lib/phone";
import { placeOrderAction, previewPromoCodeAction, type CheckoutState, type PromoPreviewResult } from "./actions";

type Line = { id: string; title: string; variant: string; quantity: number; total: number; image: string | null; url: string };
type Values = { name: string; phone: string; email: string; emirate: string; city: string; address1: string; address2: string; note: string };
type Field = keyof Values;

/** Common areas per emirate, offered as suggestions (the customer can still type anything). */
const AREAS: Record<string, string[]> = {
  Dubai: ["Dubai Marina", "JLT", "JBR", "Downtown Dubai", "Business Bay", "Al Barsha", "JVC", "Deira", "Bur Dubai", "Karama", "Al Nahda", "Al Qusais", "Mirdif", "International City", "Silicon Oasis", "Discovery Gardens", "Arjan", "Motor City", "Palm Jumeirah", "Jumeirah"],
  "Abu Dhabi": ["Al Reem Island", "Khalifa City", "Mussafah", "Al Raha", "Yas Island", "Corniche", "Al Khalidiyah", "Mohammed Bin Zayed City", "Al Reef", "Saadiyat Island", "Al Ain"],
  Sharjah: ["Al Nahda", "Al Majaz", "Al Taawun", "Al Khan", "Muwaileh", "Al Qasimia", "Al Mamzar", "University City", "Aljada"],
  Ajman: ["Al Nuaimiya", "Al Rashidiya", "Al Jurf", "Ajman Downtown", "Al Rawda", "Emirates City"],
  "Ras Al Khaimah": ["Al Nakheel", "Al Hamra", "Mina Al Arab", "Al Dhait", "Julphar"],
  Fujairah: ["Fujairah City", "Dibba", "Al Faseel", "Merashid"],
  "Umm Al Quwain": ["Al Salama", "Al Raas", "Al Ramlah"],
};

const STORE_KEY = "vp_checkout_details";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: Values): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!uaeMobile(v.phone)) e.phone = "Enter a UAE mobile number, like 50 123 4567.";
  if (v.email.trim() && !EMAIL.test(v.email.trim())) e.email = "This email doesn't look right. Leave it empty if you like.";
  if (!v.emirate) e.emirate = "Choose your emirate.";
  if (v.city.trim().length < 2) e.city = "Enter your area, e.g. Al Nahda.";
  if (v.address1.trim().length < 4) e.address1 = "Enter the building and street so the driver can find you.";
  return e;
}

const ORDER: Field[] = ["name", "phone", "email", "emirate", "city", "address1"];

export function CheckoutForm(props: {
  emirates: readonly string[];
  note: string;
  lines: Line[];
  subtotal: number;
  shipping: number;
  freeShippingOver: number;
  minOrder: number;
  moneyFormat: string;
  text: { heading: string; button: string; confirmNote: string; vatNote: string; codLabel: string };
  trust: string[];
  cityPromises: { city: string; promise: string }[];
  whatsapp: string;
}) {
  const { lines, subtotal, shipping, freeShippingOver, minOrder, text } = props;
  const money = (n: number) => formatMoney(n, props.moneyFormat);
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrderAction, { values: { note: props.note } });

  const [v, setV] = useState<Values>({
    name: state.values?.name ?? "",
    phone: state.values?.phone ?? "",
    email: state.values?.email ?? "",
    emirate: state.values?.emirate ?? "",
    city: state.values?.city ?? "",
    address1: state.values?.address1 ?? "",
    address2: state.values?.address2 ?? "",
    note: state.values?.note ?? props.note ?? "",
  });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [remember, setRemember] = useState(true);
  const [sumOpen, setSumOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [promoOpen, setPromoOpen] = useState(Boolean(state.values?.promoCode));
  const [promoInput, setPromoInput] = useState(state.values?.promoCode ?? "");
  const [promo, setPromo] = useState<PromoPreviewResult | null>(null);
  const [checkingPromo, startPromo] = useTransition();

  // returning customers: fill in what they used last time
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null") as Partial<Values> | null;
      if (saved) setV((cur) => ({ ...cur, ...Object.fromEntries(Object.entries(saved).filter(([k, val]) => val && !cur[k as Field])) }));
    } catch {}
  }, []);

  // server-side answers (after a failed submit) win over local state
  useEffect(() => {
    if (state.values) setV((cur) => ({ ...cur, ...Object.fromEntries(Object.entries(state.values!).filter(([k]) => k in cur)) }));
    if (state.fieldErrors || state.error) setTried(true);
  }, [state]);

  const errors = validate(v);
  const serverErr = state.fieldErrors ?? {};
  const show = (f: Field) => (tried || touched[f] ? errors[f] || (serverErr as Record<string, string>)[f] : undefined);
  const set = (f: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [f]: e.target.value }));
  const blur = (f: Field) => () => setTouched((t) => ({ ...t, [f]: true }));

  const discount = promo && promo.ok ? promo.discount : 0;
  const total = Math.max(0, subtotal + shipping - discount);
  const belowMin = minOrder > 0 && subtotal < minOrder;
  const toFree = freeShippingOver > 0 && shipping > 0 ? freeShippingOver - subtotal : 0;
  const mobile = uaeMobile(v.phone);
  const promise = props.cityPromises.find((c) => c.city.trim().toLowerCase() === v.emirate.toLowerCase());
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    setTried(true);
    const errs = validate(v);
    const first = ORDER.find((f) => errs[f]);
    if (first || belowMin) {
      e.preventDefault();
      if (first) {
        const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
      }
      return;
    }
    try {
      if (remember) {
        const { note: _note, ...keep } = v;
        void _note;
        localStorage.setItem(STORE_KEY, JSON.stringify(keep));
      } else localStorage.removeItem(STORE_KEY);
    } catch {}
  }

  function applyPromo() {
    startPromo(async () => {
      const res = await previewPromoCodeAction(promoInput);
      setPromo(res);
      if (res.ok) setPromoInput(res.code);
    });
  }

  const err = (f: Field) => {
    const m = show(f);
    return m ? (
      <p className="vp-co__err" id={`co-${f}-err`} role="alert">
        {m}
      </p>
    ) : null;
  };
  const okMark = (f: Field) => (touched[f] && !errors[f] && v[f].trim() ? <span className="vp-co__ok" aria-hidden="true">✓</span> : null);

  const summary = (
    <>
      <ul className="vp-co__lines">
        {lines.map((l) => (
          <li key={l.id}>
            <a href={l.url} className="vp-co__thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.image ? <img src={l.image} alt="" width={64} height={64} /> : null}
              <span className="vp-co__qty">{l.quantity}</span>
            </a>
            <div className="vp-co__line-info">
              <p className="vp-co__line-title">{l.title}</p>
              {l.variant && <p className="vp-co__line-variant">{l.variant}</p>}
              <p className="vp-co__line-qty">Qty {l.quantity}</p>
            </div>
            <span className="vp-co__line-total">{money(l.total)}</span>
          </li>
        ))}
      </ul>
      <a href="/cart" className="vp-co__edit">Edit cart</a>

      <div className="vp-co__promo">
        {!promoOpen ? (
          <button type="button" className="vp-co__link" onClick={() => setPromoOpen(true)}>
            Have a promo code?
          </button>
        ) : (
          <>
            <div className="vp-co__promo-row">
              <input
                form="vp-checkout"
                name="promoCode"
                value={promoInput}
                onChange={(e) => {
                  setPromoInput(e.target.value.toUpperCase());
                  if (promo) setPromo(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (promoInput.trim()) applyPromo();
                  }
                }}
                placeholder="Promo code"
                aria-label="Promo code"
                autoComplete="off"
              />
              <button type="button" disabled={!promoInput.trim() || checkingPromo} onClick={applyPromo}>
                {checkingPromo ? "…" : "Apply"}
              </button>
            </div>
            {serverErr.promoCode && <p className="vp-co__err">{serverErr.promoCode}</p>}
            {promo && !promo.ok && <p className="vp-co__err">{promo.error}</p>}
            {promo && promo.ok && <p className="vp-co__promo-ok">✓ {promo.code} applied, {promo.label}</p>}
          </>
        )}
      </div>

      <dl className="vp-co__totals">
        <div>
          <dt>Subtotal · {itemCount} {itemCount === 1 ? "item" : "items"}</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>{shipping > 0 ? money(shipping) : <b className="vp-co__free">Free</b>}</dd>
        </div>
        {discount > 0 && (
          <div className="vp-co__disc">
            <dt>Discount</dt>
            <dd>−{money(discount)}</dd>
          </div>
        )}
        <div className="vp-co__grand">
          <dt>Total to pay on delivery</dt>
          <dd>{money(total)}</dd>
        </div>
      </dl>
      {text.vatNote && <p className="vp-co__vat">{text.vatNote}</p>}
      {toFree > 0 && (
        <div className="vp-co__freebar">
          <p>Add <b>{money(toFree)}</b> more for free delivery</p>
          <span><i style={{ width: `${Math.min(100, (subtotal / freeShippingOver) * 100)}%` }} /></span>
        </div>
      )}
    </>
  );

  return (
    <section className="vp-co">
      <div className="vp-co__inner">
        <header className="vp-co__head">
          <a href="/cart" className="vp-co__back">← Back to cart</a>
          <h1>{text.heading}</h1>
          <ol className="vp-co__steps" aria-label="Checkout steps">
            <li className="is-done">Cart</li>
            <li className="is-on" aria-current="step">Details</li>
            <li>Done</li>
          </ol>
        </header>

        <div className="vp-co__grid">
          {/* summary: collapsible on phones, sticky column on desktop */}
          <aside className={`vp-co__summary${sumOpen ? " is-open" : ""}`} aria-label="Order summary">
            <button type="button" className="vp-co__sum-toggle" onClick={() => setSumOpen((o) => !o)} aria-expanded={sumOpen}>
              <span>{sumOpen ? "Hide" : "Show"} order summary ({itemCount})</span>
              <b>{money(total)}</b>
            </button>
            <div className="vp-co__sum-body">
              <h2 className="vp-co__sum-title">Your order</h2>
              {summary}
            </div>
            <ul className="vp-co__trust">
              {props.trust.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {props.whatsapp && (
              <a className="vp-co__help" href={`https://wa.me/${props.whatsapp}?text=${encodeURIComponent("Hi, I need help with my order on vappods.ae")}`} target="_blank" rel="noopener noreferrer">
                Need help? Chat with us on WhatsApp
              </a>
            )}
          </aside>

          <form id="vp-checkout" ref={formRef} action={action} onSubmit={onSubmit} className="vp-co__form" noValidate>
            {state.error && (
              <div role="alert" className="vp-co__alert">
                {state.error}
              </div>
            )}

            <fieldset className="vp-co__card">
              <legend><span className="vp-co__num">1</span> Your details</legend>
              <div className="vp-co__field" data-field="name">
                <label htmlFor="co-name">Full name</label>
                <div className="vp-co__control">
                  <input id="co-name" name="name" value={v.name} onChange={set("name")} onBlur={blur("name")} autoComplete="name" aria-invalid={Boolean(show("name"))} aria-describedby={show("name") ? "co-name-err" : undefined} />
                  {okMark("name")}
                </div>
                {err("name")}
              </div>
              <div className="vp-co__two">
                <div className="vp-co__field" data-field="phone">
                  <label htmlFor="co-phone">Mobile number (WhatsApp)</label>
                  <div className={`vp-co__phone${show("phone") ? " is-bad" : ""}`}>
                    <span className="vp-co__cc">+971</span>
                    <input
                      id="co-phone"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="50 123 4567"
                      value={v.phone}
                      onChange={set("phone")}
                      onBlur={() => {
                        blur("phone")();
                        if (mobile) setV((x) => ({ ...x, phone: prettyMobile(mobile) }));
                      }}
                      aria-invalid={Boolean(show("phone"))}
                      aria-describedby={show("phone") ? "co-phone-err" : "co-phone-hint"}
                    />
                    {okMark("phone")}
                  </div>
                  <input type="hidden" name="phone" value={mobile ? `+971 ${prettyMobile(mobile)}` : v.phone} />
                  {err("phone") ?? <p className="vp-co__hint" id="co-phone-hint">We&apos;ll call or WhatsApp this number to confirm.</p>}
                </div>
                <div className="vp-co__field" data-field="email">
                  <label htmlFor="co-email">Email <em>(optional)</em></label>
                  <div className="vp-co__control">
                    <input id="co-email" name="email" type="email" value={v.email} onChange={set("email")} onBlur={blur("email")} autoComplete="email" aria-invalid={Boolean(show("email"))} />
                  </div>
                  {err("email") ?? <p className="vp-co__hint">For your order receipt.</p>}
                </div>
              </div>
            </fieldset>

            <fieldset className="vp-co__card">
              <legend><span className="vp-co__num">2</span> Delivery address</legend>
              <div className="vp-co__field" data-field="emirate">
                <span className="vp-co__label" id="co-emirate-label">Emirate</span>
                <div className="vp-co__chips" role="radiogroup" aria-labelledby="co-emirate-label">
                  {props.emirates.map((e) => (
                    <button
                      key={e}
                      type="button"
                      role="radio"
                      aria-checked={v.emirate === e}
                      className={`vp-co__chip${v.emirate === e ? " is-on" : ""}`}
                      onClick={() => {
                        setV((x) => ({ ...x, emirate: e }));
                        setTouched((t) => ({ ...t, emirate: true }));
                      }}
                    >
                      {e}
                    </button>
                  ))}
                </div>
                <input type="hidden" name="emirate" value={v.emirate} />
                {err("emirate")}
                {promise && <p className="vp-co__promise">🚚 {promise.promise}</p>}
              </div>
              <div className="vp-co__field" data-field="city">
                <label htmlFor="co-city">Area</label>
                <div className="vp-co__control">
                  <input id="co-city" name="city" list="co-areas" value={v.city} onChange={set("city")} onBlur={blur("city")} autoComplete="address-level2" placeholder={v.emirate ? `e.g. ${(AREAS[v.emirate] ?? ["Al Nahda"])[0]}` : "Choose your emirate first"} aria-invalid={Boolean(show("city"))} />
                  {okMark("city")}
                </div>
                <datalist id="co-areas">
                  {(AREAS[v.emirate] ?? []).map((a) => <option key={a} value={a} />)}
                </datalist>
                {err("city")}
              </div>
              <div className="vp-co__field" data-field="address1">
                <label htmlFor="co-address1">Building name / number and street</label>
                <div className="vp-co__control">
                  <input id="co-address1" name="address1" value={v.address1} onChange={set("address1")} onBlur={blur("address1")} autoComplete="address-line1" placeholder="e.g. Marina Heights Tower, Al Marsa Street" aria-invalid={Boolean(show("address1"))} />
                  {okMark("address1")}
                </div>
                {err("address1")}
              </div>
              <div className="vp-co__field">
                <label htmlFor="co-address2">Flat / villa number and landmark <em>(optional)</em></label>
                <div className="vp-co__control">
                  <input id="co-address2" name="address2" value={v.address2} onChange={set("address2")} autoComplete="address-line2" placeholder="e.g. Flat 1204, near Carrefour" />
                </div>
              </div>
              <div className="vp-co__field">
                <label htmlFor="co-note">Note for the driver <em>(optional)</em></label>
                <textarea id="co-note" name="note" rows={2} value={v.note} onChange={set("note")} placeholder="Best time to call, gate code…" />
              </div>
              <div aria-hidden="true" className="vp-co__hp">
                <label>
                  Company website
                  <input name="company_website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
            </fieldset>

            <fieldset className="vp-co__card">
              <legend><span className="vp-co__num">3</span> Payment</legend>
              <label className="vp-co__pay">
                <input type="radio" name="payment" value="cod" defaultChecked />
                <span className="vp-co__radio" aria-hidden="true" />
                <span>
                  <b>{text.codLabel}</b>
                  <small>Pay the driver in cash or by card when your order arrives. Nothing to pay now.</small>
                </span>
              </label>
            </fieldset>

            <div className="vp-co__submit">
              {belowMin && <p className="vp-co__alert">The minimum order is {money(minOrder)}. Add {money(minOrder - subtotal)} more to continue.</p>}
              {tried && ORDER.some((f) => errors[f]) && <p className="vp-co__alert">Please fix the fields marked in red.</p>}
              <label className="vp-co__remember">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Save my details for next time on this device
              </label>
              <button type="submit" className="vp-co__btn" disabled={pending || belowMin}>
                {pending ? "Placing your order…" : `${text.button} · ${money(total)}`}
              </button>
              <p className="vp-co__note">{text.confirmNote}</p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

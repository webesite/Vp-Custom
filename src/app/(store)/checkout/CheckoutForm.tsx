"use client";

import { useActionState, useState, useTransition } from "react";
import { placeOrderAction, previewPromoCodeAction, type CheckoutState, type PromoPreviewResult } from "./actions";

const INPUT = "w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/10";
const LABEL = "block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1.5";

export function CheckoutForm({ emirates, note }: { emirates: readonly string[]; note: string }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrderAction, { values: { note } });
  const [promoInput, setPromoInput] = useState(state.values?.promoCode ?? "");
  const [promoState, setPromoState] = useState<PromoPreviewResult | null>(null);
  const [checkingPromo, startPromo] = useTransition();

  const val = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const field = (name: keyof NonNullable<CheckoutState["values"]>, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`co-${name}`} className={LABEL}>{label}</label>
      <input id={`co-${name}`} name={name} defaultValue={val[name] ?? ""} key={`${name}:${val[name] ?? ""}`} className={INPUT} aria-invalid={Boolean(err[name])} {...props} />
      {err[name] && <p className="mt-1 text-xs font-bold text-success">{err[name]}</p>}
    </div>
  );

  function applyPromo() {
    startPromo(async () => {
      const res = await previewPromoCodeAction(promoInput);
      setPromoState(res);
      if (res.ok) setPromoInput(res.code);
    });
  }

  return (
    <form action={action} className="space-y-6" noValidate>
      {state.error && <div role="alert" className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-bold text-success">{state.error}</div>}

      <fieldset className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-4">
        <legend className="px-1 text-xs font-black uppercase tracking-widest text-zinc-500">Contact</legend>
        {field("name", "Full name", { autoComplete: "name", required: true })}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {field("phone", "Phone (WhatsApp)", { autoComplete: "tel", inputMode: "tel", required: true, placeholder: "+971 5x xxx xxxx" })}
          {field("email", "Email (optional)", { autoComplete: "email", type: "email" })}
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-4">
        <legend className="px-1 text-xs font-black uppercase tracking-widest text-zinc-500">Delivery address</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="co-emirate" className={LABEL}>Emirate</label>
            <select id="co-emirate" name="emirate" defaultValue={val.emirate ?? ""} key={`emirate:${val.emirate ?? ""}`} className={INPUT} required>
              <option value="" disabled>Select</option>
              {emirates.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            {err.emirate && <p className="mt-1 text-xs font-bold text-success">{err.emirate}</p>}
          </div>
          {field("city", "Area / City", { autoComplete: "address-level2", required: true })}
        </div>
        {field("address1", "Building, street", { autoComplete: "address-line1", required: true })}
        {field("address2", "Flat / villa, landmark (optional)", { autoComplete: "address-line2" })}
        <div>
          <label htmlFor="co-note" className={LABEL}>Order note (optional)</label>
          <textarea id="co-note" name="note" rows={3} defaultValue={val.note ?? ""} key={`note:${val.note ?? ""}`} className={`${INPUT} resize-none`} />
        </div>
        <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
          <label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-3">
        <legend className="px-1 text-xs font-black uppercase tracking-widest text-zinc-500">Promo code</legend>
        <div className="flex gap-2">
          <input
            id="co-promoCode"
            name="promoCode"
            value={promoInput}
            onChange={(e) => {
              setPromoInput(e.target.value.toUpperCase());
              if (promoState) setPromoState(null);
            }}
            placeholder="Enter discount code (optional)"
            className={`${INPUT} uppercase`}
          />
          <button
            type="button"
            disabled={!promoInput.trim() || checkingPromo}
            onClick={applyPromo}
            className="shrink-0 rounded-xl bg-zinc-900 px-5 py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-zinc-700 disabled:opacity-40"
          >
            {checkingPromo ? "Checking…" : "Apply"}
          </button>
        </div>
        {err.promoCode && <p className="text-xs font-bold text-rose-600">{err.promoCode}</p>}
        {promoState && !promoState.ok && <p className="text-xs font-bold text-rose-600">{promoState.error}</p>}
        {promoState && promoState.ok && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
            <span>Code {promoState.code} applied ({promoState.label})</span>
            <span>−AED {promoState.discount.toFixed(2)} · New total AED {promoState.total.toFixed(2)}</span>
          </div>
        )}
      </fieldset>

      <fieldset className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6">
        <legend className="px-1 text-xs font-black uppercase tracking-widest text-zinc-500">Payment</legend>
        <label className="flex items-center gap-3 rounded-xl border-2 border-zinc-950 px-4 py-3">
          <input type="radio" name="payment" value="cod" defaultChecked className="accent-zinc-950" />
          <span className="text-sm font-bold text-zinc-900">Cash on Delivery</span>
        </label>
      </fieldset>

      <button type="submit" disabled={pending} className="w-full font-black uppercase tracking-widest text-xs py-4 rounded-full flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer bg-zinc-950 hover:bg-brand text-white disabled:opacity-60 disabled:cursor-wait">
        {pending ? "Placing order…" : "Place order"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="vp-acc__form" noValidate>
      <label className="vp-acc__label" htmlFor="acc-mobile">Mobile number</label>
      <div className="vp-acc__field vp-acc__field--phone">
        <span className="vp-acc__prefix">+971</span>
        <input id="acc-mobile" name="mobile" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="50 123 4567" defaultValue={state.mobile} required />
      </div>
      <label className="vp-acc__label" htmlFor="acc-order">Order number</label>
      <div className="vp-acc__field">
        <span className="vp-acc__prefix">#</span>
        <input id="acc-order" name="order" inputMode="numeric" placeholder="1001" defaultValue={state.order} required />
      </div>
      {state.error && (
        <p className="vp-acc__error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="vp-acc__btn" disabled={pending}>
        {pending ? "Checking…" : "View my orders"}
      </button>
    </form>
  );
}

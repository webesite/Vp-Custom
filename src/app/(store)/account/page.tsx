import type { Metadata } from "next";
import Link from "next/link";
import { currentCustomerMobile } from "@/lib/customer-session";
import { getAccount } from "@/lib/data/customer-account";
import { getBusinessFacts } from "@/lib/data/about";
import { getMoneyFormats } from "@/lib/data/shop";
import { formatMoney } from "@/lib/money-format";
import { prettyMobile } from "@/lib/phone";
import { LoginForm } from "./LoginForm";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const STEPS = ["new", "confirmed", "shipped", "delivered"] as const;
const STATUS: Record<string, { label: string; tone: string }> = {
  new: { label: "Order placed", tone: "info" },
  confirmed: { label: "Confirmed", tone: "info" },
  shipped: { label: "On the way", tone: "warn" },
  delivered: { label: "Delivered", tone: "ok" },
  returned: { label: "Returned", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "bad" },
};
const thumb = (url: string | null) => (url ? `${url}${url.includes("?") ? "&" : "?"}width=120` : null);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

/** Customer account: sign in with mobile + order number, then see every order placed with that mobile. */
export default async function AccountPage() {
  const [mobile, facts] = await Promise.all([currentCustomerMobile(), getBusinessFacts().catch(() => null)]);
  const wa = facts?.whatsapp && /^https:\/\//.test(facts.whatsapp) ? facts.whatsapp : "";

  if (!mobile) {
    return (
      <section className="vp-acc">
        <div className="vp-acc__card vp-acc__login">
          <span className="vp-acc__badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
          </span>
          <h1 className="vp-acc__title">My account</h1>
          <p className="vp-acc__sub">Track your orders and see your order history. Sign in with your mobile number and any order number. No password needed.</p>
          <LoginForm />
          <p className="vp-acc__help">
            Your order number is on your order confirmation.{" "}
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer">Can&apos;t find it? WhatsApp us</a>
            ) : (
              <Link href="/pages/contact">Can&apos;t find it? Contact us</Link>
            )}
          </p>
        </div>
        <p className="vp-acc__new">
          No orders yet? <Link href="/collections/all">Shop pod kits →</Link>
        </p>
      </section>
    );
  }

  const [account, fmt] = await Promise.all([getAccount(mobile), getMoneyFormats()]);
  const money = (n: number) => formatMoney(n, fmt.money).replace(/\.00(?!\d)/, "");
  const open = account.orders.filter((o) => ["new", "confirmed", "shipped"].includes(o.status)).length;

  return (
    <section className="vp-acc">
      <div className="vp-acc__head">
        <div className="vp-acc__hello">
          <span className="vp-acc__avatar" aria-hidden="true">{(account.name || "V").slice(0, 1).toUpperCase()}</span>
          <div>
            <h1 className="vp-acc__title">{account.name ? `Hi, ${account.name}` : "My account"}</h1>
            <p className="vp-acc__sub">{mobile.startsWith("5") ? `+971 ${prettyMobile(mobile)}` : `Mobile ending ${mobile.slice(-4)}`}</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="vp-acc__ghost">Sign out</button>
        </form>
      </div>

      <div className="vp-acc__stats">
        <div><strong>{account.orders.length}</strong><span>Orders</span></div>
        <div><strong>{open}</strong><span>In progress</span></div>
        <Link href="/pages/wishlist"><strong>♡</strong><span>Wishlist</span></Link>
        {wa ? (
          <a href={wa} target="_blank" rel="noopener noreferrer"><strong>💬</strong><span>Help</span></a>
        ) : (
          <Link href="/pages/contact"><strong>💬</strong><span>Help</span></Link>
        )}
      </div>

      <h2 className="vp-acc__h2">My orders</h2>
      {account.orders.length === 0 && <p className="vp-acc__sub">No orders yet.</p>}
      <ul className="vp-acc__orders">
        {account.orders.map((o) => {
          const st = STATUS[o.status] ?? STATUS.new;
          const step = STEPS.indexOf(o.status as (typeof STEPS)[number]);
          return (
            <li key={o.number} className="vp-acc__card vp-acc__order">
              <div className="vp-acc__order-top">
                <div>
                  <p className="vp-acc__order-no">Order #{o.number}</p>
                  <p className="vp-acc__muted">{fmtDate(o.createdAt)} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}</p>
                </div>
                <span className={`vp-acc__status is-${st.tone}`}>{st.label}</span>
              </div>
              {step >= 0 && (
                <ol className="vp-acc__steps" aria-label={`Status: ${st.label}`}>
                  {STEPS.map((s, i) => (
                    <li key={s} className={i <= step ? "is-done" : ""}>
                      <span>{STATUS[s].label}</span>
                    </li>
                  ))}
                </ol>
              )}
              <ul className="vp-acc__lines">
                {o.lines.slice(0, 3).map((l, i) => (
                  <li key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {thumb(l.image) ? <img src={thumb(l.image)!} alt="" width={52} height={52} loading="lazy" /> : <span className="vp-acc__ph" />}
                    <span className="vp-acc__line-text">
                      <Link href={`/products/${l.handle}`}>{l.title}</Link>
                      <span className="vp-acc__muted">{[l.variantTitle !== "Default Title" ? l.variantTitle : "", `Qty ${l.quantity}`].filter(Boolean).join(" · ")}</span>
                    </span>
                  </li>
                ))}
                {o.lines.length > 3 && <li className="vp-acc__muted">+ {o.lines.length - 3} more</li>}
              </ul>
              <div className="vp-acc__order-foot">
                <span>Total <strong>{money(o.total)}</strong></span>
                <Link href={`/checkout/thank-you/${o.token}`} className="vp-acc__link">View order →</Link>
              </div>
            </li>
          );
        })}
      </ul>

      {account.addresses.length > 0 && (
        <>
          <h2 className="vp-acc__h2">Delivery addresses</h2>
          <div className="vp-acc__addresses">
            {account.addresses.map((a, i) => (
              <div key={i} className="vp-acc__card vp-acc__address">
                <strong>{a.name}</strong>
                <span>{[a.address1, a.address2].filter(Boolean).join(", ")}</span>
                <span>{[a.city, a.province].filter(Boolean).join(", ")}</span>
              </div>
            ))}
          </div>
          <p className="vp-acc__muted vp-acc__note">Your last address is filled in for you at checkout.</p>
        </>
      )}
    </section>
  );
}

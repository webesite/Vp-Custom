import type { PageInfo } from "@/lib/admin/common";

export type SP = Promise<Record<string, string | string[] | undefined>>;
export const sp1 = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function Notice({ ok, err }: { ok?: string; err?: string }) {
  if (err) return <div className="notice err">{err}</div>;
  if (ok) return <div className="notice ok">{ok}</div>;
  return null;
}

export function PageHead({ title, crumb, children }: { title: string; crumb?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="a-head">
      <div>
        {crumb && (
          <div className="crumb">
            <a href={crumb.href}>← {crumb.label}</a>
          </div>
        )}
        <h1>{title}</h1>
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

export function Pager({ base, pageInfo, q }: { base: string; pageInfo: PageInfo; q?: string }) {
  const qs = (k: string, v: string | null) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (v) p.set(k, v);
    return `${base}?${p.toString()}`;
  };
  return (
    <div className="pager">
      {pageInfo.hasPreviousPage && pageInfo.startCursor && <a className="btn sm" href={qs("before", pageInfo.startCursor)}>← Previous</a>}
      {pageInfo.hasNextPage && pageInfo.endCursor && <a className="btn sm" href={qs("after", pageInfo.endCursor)}>Next →</a>}
    </div>
  );
}

export function SearchBox({ action, q, placeholder }: { action: string; q: string; placeholder: string }) {
  return (
    <form action={action} method="get" className="row" style={{ marginBottom: 12 }}>
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} style={{ maxWidth: 420 }} />
      <button className="btn" type="submit">Search</button>
      {q && <a className="btn" href={action}>Clear</a>}
    </form>
  );
}

const TONES: Record<string, string> = {
  ACTIVE: "green", PAID: "green", FULFILLED: "green", SUBSCRIBED: "green",
  DRAFT: "amber", PENDING: "amber", UNFULFILLED: "amber", PARTIALLY_FULFILLED: "amber", PARTIALLY_PAID: "amber", AUTHORIZED: "blue",
  ARCHIVED: "", REFUNDED: "red", VOIDED: "red", CANCELLED: "red",
};
export function Badge({ v }: { v: string | null | undefined }) {
  if (!v) return null;
  return <span className={`badge ${TONES[v] ?? ""}`}>{v.replace(/_/g, " ").toLowerCase()}</span>;
}

export const fmtDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
export const fmtMoney = (amount: string | number, currency = "AED") => `${currency} ${Number(amount).toFixed(2)}`;

/** Runs an Admin API read; errors become a notice instead of a crashed page. */
export async function load<T>(fn: () => Promise<T>): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await fn(), error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : String(e) };
  }
}

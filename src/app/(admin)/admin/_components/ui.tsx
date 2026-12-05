import type { OrderStatus } from "@/lib/admin/order-workflow";

/* Small shared pieces for the new admin panel (server-safe, no hooks). */

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-amber-50 text-amber-700 ring-amber-100",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-100",
  shipped: "bg-violet-50 text-violet-700 ring-violet-100",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  returned: "bg-rose-50 text-rose-700 ring-rose-100",
  cancelled: "bg-slate-100 text-slate-500 ring-slate-200",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function money(amount: string | number, currency = "AED"): string {
  const n = typeof amount === "number" ? amount : parseFloat(amount || "0");
  return `${currency} ${(Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Dates shown in UAE time, whatever the server's timezone is. */
export function dateTime(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-100 bg-white shadow-sm ${className}`}>
      {(title || action) && (
        <div className="vm-sechead flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          {title && <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="vm-hero mb-6 flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-[22px] font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

/** wa.me link for a UAE number (05x… / +9715x… / 9715x…). */
export function whatsappUrl(phone: string, text: string): string | null {
  let d = (phone || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "971" + d.slice(1);
  if (d.length === 9 && d.startsWith("5")) d = "971" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

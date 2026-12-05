import Link from "next/link";

const TABS = [
  { href: "/admin/content/hero", label: "Hero slides" },
  { href: "/admin/content/cards", label: "Brand cards" },
  { href: "/admin/content/sections", label: "Home sections" },
  { href: "/admin/content/testimonials", label: "Testimonials" },
  { href: "/admin/content/faqs", label: "FAQs" },
  { href: "/admin/seo", label: "SEO (Google title & description)" },
];

/** Sub-navigation shared by the homepage content pages. */
export function ContentTabs({ active }: { active: string }) {
  return (
    <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`rounded-lg px-3.5 py-2 text-sm ${t.href === active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

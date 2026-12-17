"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  FileText,
  Globe,
  Home,
  LayoutGrid,
  Mail,
  Megaphone,
  Newspaper,
  Package,
  Palette,
  Percent,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";

export const SETTING_GROUPS: { key: string; label: string; desc: string; icon: LucideIcon; tone: string; href?: string }[] = [
  { key: "store", label: "Store", desc: "Store details, announcement bar, currency, cache", icon: Megaphone, tone: "bg-violet-100 text-violet-600" },
  { key: "theme", label: "Theme, header & footer", desc: "Logo, colours, fonts, links, mega banner", icon: Palette, tone: "bg-pink-100 text-pink-600" },
  { key: "home", label: "Home page", desc: "Section order, promo banners, tiles, trust numbers", icon: Home, tone: "bg-sky-100 text-sky-600" },
  { key: "inventory", label: "Inventory", desc: "Count stock, or just in stock / out of stock", icon: Boxes, tone: "bg-teal-100 text-teal-600" },
  { key: "checkout", label: "Cart & checkout", desc: "Delivery fee, delivery per city, payment labels", icon: ShoppingCart, tone: "bg-emerald-100 text-emerald-600" },
  { key: "cards", label: "Cart drawer & cards", desc: "Side cart texts, product card buttons and footer", icon: ShoppingBag, tone: "bg-green-100 text-green-600" },
  { key: "product", label: "Product page", desc: "Trust badges, shipping & returns, spec order", icon: Package, tone: "bg-amber-100 text-amber-600" },
  { key: "collection", label: "Collection page", desc: "Paging, Shop All hero, sorting, filters, quiz", icon: LayoutGrid, tone: "bg-indigo-100 text-indigo-600" },
  { key: "blog", label: "Blog", desc: "Blog categories and badge colours", icon: Newspaper, tone: "bg-cyan-100 text-cyan-600" },
  { key: "info", label: "Info pages", desc: "Page subtitles, About and Contact pages", icon: FileText, tone: "bg-rose-100 text-rose-600" },
  { key: "discounts", label: "Discounts", desc: "Promo codes and minimum order rules", icon: Percent, tone: "bg-amber-100 text-amber-600", href: "/admin/discounts" },
  { key: "emails", label: "Emails", desc: "Order emails, staff alerts, templates, log", icon: Mail, tone: "bg-violet-100 text-violet-600", href: "/admin/emails" },
  { key: "seo", label: "SEO & site icon", desc: "Google title & description of the main pages, favicon", icon: Globe, tone: "bg-lime-100 text-lime-700", href: "/admin/seo" },
  { key: "tracking", label: "Tracking & verification", desc: "Analytics, Search Console, Tag Manager, Meta Pixel, Clarity", icon: BarChart3, tone: "bg-orange-100 text-orange-600", href: "/admin/tracking" },
  { key: "redirects", label: "Redirects (SEO)", desc: "Old links that forward to new pages", icon: ArrowLeftRight, tone: "bg-slate-100 text-slate-600", href: "/admin/redirects" },
  { key: "staff", label: "Staff & access", desc: "Team logins and granular permissions", icon: ShieldCheck, tone: "bg-sky-100 text-sky-600", href: "/admin/staff" },
];

/** Left settings menu (desktop) / scrollable chips (phone), with a filter box. */
export function SettingsNav({ active }: { active: string }) {
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  const list = SETTING_GROUPS.filter((g) => !ql || g.label.toLowerCase().includes(ql) || g.desc.toLowerCase().includes(ql));
  return (
    <nav className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm lg:sticky lg:top-[124px]">
      <div className="relative mb-2">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search settings"
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>
      <ul className="flex list-none gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {list.map((g) => {
          const on = g.key === active;
          const Icon = g.icon;
          return (
            <li key={g.key} className="shrink-0">
              <Link
                href={g.href || `/admin/settings?tab=${g.key}`}
                className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition ${on ? "bg-violet-50 ring-1 ring-violet-200" : "hover:bg-slate-50"}`}
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${on ? "vm-accent-grad" : g.tone}`}>
                  <Icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className={`block whitespace-nowrap text-sm font-semibold ${on ? "text-violet-700" : "text-slate-700"}`}>{g.label}</span>
                  <span className="hidden truncate text-xs text-slate-400 lg:block">{g.desc}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {!list.length && <li className="px-2 py-3 text-sm text-slate-400">Nothing found.</li>}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_BRAND, isAdminDemo } from "@/lib/admin/brand";
import { ADMIN_THEME_CSS } from "./theme";
import { AppTools, disableAlertsOnThisDevice } from "./app-tools";
import { NewMenu, QuickSearch } from "./quick-bar";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderOpen,
  Boxes,
  Users,
  Image as ImageIcon,
  Layers,
  Menu as MenuIcon,
  PenLine,
  FileText,
  Settings,
  ExternalLink,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight,
  Store,
  Megaphone,
  Globe,
  ShieldCheck,
  UserRound,
  MessageSquare,
  Database,
  Palette,
  UsersRound,
} from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  classic?: boolean;
  perm?: string;
};

/** The logged-in person, as the sidebar needs it. */
export interface ShellMe {
  name: string;
  isOwner: boolean;
  perms: string[];
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, perm: "reports" },
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag, perm: "orders.view" },
    ],
  },
  {
    group: "Catalog",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, perm: "catalog" },
      { label: "Categories", href: "/admin/collections", icon: FolderOpen, perm: "catalog" },
      { label: "Stock", href: "/admin/stock", icon: Boxes, perm: "catalog" },
    ],
  },
  {
    group: "Customers",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Users, perm: "customers.view" },
      { label: "Messages", href: "/admin/messages", icon: MessageSquare, perm: "customers.view" },
      { label: "Email marketing", href: "/admin/marketing", icon: Megaphone, perm: "marketing" },
    ],
  },
  {
    group: "Website",
    items: [
      { label: "Homepage", href: "/admin/content", icon: Layers, perm: "website" },
      { label: "Menu", href: "/admin/menus", icon: MenuIcon, perm: "website" },
      { label: "Blog", href: "/admin/articles", icon: PenLine, perm: "website" },
      { label: "Blog authors", href: "/admin/articles/authors", icon: UsersRound, perm: "website" },
      { label: "Pages", href: "/admin/pages", icon: FileText, perm: "website" },
      { label: "Media", href: "/admin/files", icon: ImageIcon, perm: "website" },
      { label: "SEO", href: "/admin/seo", icon: Globe, perm: "website" },
    ],
  },
  {
    group: "Settings",
    items: [
      { label: "Settings", href: "/admin/settings", icon: Settings, perm: "settings" },
      { label: "Staff & access", href: "/admin/staff", icon: ShieldCheck, perm: "owner" },
      { label: "My account", href: "/admin/account", icon: UserRound },
    ],
  },
  {
    group: "Advanced",
    items: [
      { label: "Theme templates", href: "/admin/theme", icon: Palette, perm: "website" },
      { label: "Metaobjects", href: "/admin/metaobjects", icon: Database, perm: "website" },
    ],
  },
];

/* Pages that are reached from inside another section (not in the sidebar). */
const ALIASES: Record<string, string> = {
  "/admin/redirects": "/admin/settings",
  "/admin/emails": "/admin/settings",
  "/admin/discounts": "/admin/settings",
  "/admin/tracking": "/admin/settings",
  "/admin/reviews": "/admin/products",
  "/admin/flavors": "/admin/products",
  "/admin/reports": "/admin",
};

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/articles" && pathname.startsWith("/admin/articles/authors")) return false;
  const alias = Object.keys(ALIASES).find((k) => pathname.startsWith(k));
  if (alias) return ALIASES[alias] === href;
  return !href.includes("?") && (pathname === href || pathname.startsWith(`${href}/`));
}

export function AdminShell({
  children,
  newOrders = 0,
  me,
  demoMode = isAdminDemo,
  logoUrl = "",
}: {
  children: React.ReactNode;
  newOrders?: number;
  me: ShellMe;
  demoMode?: boolean;
  logoUrl?: string;
}) {
  const pathname = usePathname() || "/admin";
  // Only the sections this person may open (the server checks again on every page and action).
  const allowed = (perm?: string) => !perm || me.isOwner || (perm !== "owner" && me.perms.includes(perm));
  const NAV_ME = NAV.map((g) => ({ ...g, items: g.items.filter((it) => allowed(it.perm)) })).filter((g) => g.items.length);
  const seeOrders = allowed("orders.view");
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function logout() {
    await disableAlertsOnThisDevice(); // logged-out devices stop getting order alerts
    await fetch("/api/admin-panel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    router.push("/admin/login");
    router.refresh();
  }

  const current = NAV_ME.flatMap((g) => g.items).find((it) => isActive(pathname, it.href));
  const crumb = current?.label || "Dashboard";
  // Deeper pages (/admin/products/123, /admin/products/new …) get a third crumb.
  const rest = current && current.href !== "/admin" && pathname.startsWith(current.href) ? pathname.slice(current.href.length).split("/").filter(Boolean) : [];
  const sub = !rest.length
    ? ""
    : rest[0] === "new"
      ? "Create"
      : rest[0] === "bulk"
        ? "Bulk editor"
        : rest[0] === "drafts"
          ? "Draft orders"
          : rest[0] === "print"
            ? "Delivery slips"
            : crumb === "Products" || crumb === "Categories" || crumb === "Blog"
              ? "Update"
              : "Details";
  const heading = sub ? `${crumb.replace(/ies$/, "y").replace(/s$/, "")} ${sub}` : crumb;
  const brandName = demoMode ? "Webestone" : ADMIN_BRAND.name;

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className={`flex items-center border-b border-white/10 ${collapsed ? "h-16 justify-center px-2" : "flex-col items-start gap-1.5 px-4 py-4"}`}>
        <Link href="/admin" className="flex w-full items-center gap-2.5 text-white">
          {!collapsed && logoUrl ? (
            <span className="flex w-full items-center justify-center px-2 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={brandName} className="h-10 w-auto max-w-[190px] object-contain" style={{ filter: "invert(1) hue-rotate(180deg)" }} />
            </span>
          ) : (
            <>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 text-sm font-extrabold text-white shadow-sm">
                {brandName.slice(0, 2).toUpperCase()}
              </span>
              {!collapsed && <span className="text-base font-bold tracking-tight text-white">{brandName}</span>}
            </>
          )}
        </Link>
        {!collapsed && <span className="pl-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a1a1aa]">Admin panel</span>}
      </div>
      <div className={`flex-1 overflow-y-auto pb-3 ${collapsed ? "px-2 pt-2" : "px-3"}`}>
        {NAV_ME.map((g) => (
          <div key={g.group || "main"} className="mb-2">
            {g.group && !collapsed && (
              <p className="px-3 pb-1.5 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a1a1aa]">{g.group}</p>
            )}
            {g.items.map((it) => {
              const active = isActive(pathname, it.href);
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? it.label : undefined}
                  className={`group relative mb-0.5 flex items-center rounded-xl text-[14px] font-medium transition ${
                    collapsed ? "mx-auto w-11 justify-center px-0 py-1.5" : "gap-3 px-3 py-2.5"
                  } ${
                    active ? "bg-white font-semibold !text-[#0b0b0c] shadow-sm" : "!text-white hover:bg-white/10"
                  }`}
                >
                  {active && !collapsed && <span className="absolute -left-3 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#10b981]" />}
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${
                      active ? "bg-[#0b0b0c] !text-[#34d399]" : "bg-white/10 !text-white group-hover:bg-white/20"
                    }`}
                  >
                    <Icon size={16} />
                  </span>
                  {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
                  {it.href === "/admin/orders" && newOrders > 0 && (
                    <span className={`rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white ${collapsed ? "absolute right-0.5 top-0.5" : ""}`}>{newOrders}</span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noreferrer" title={collapsed ? "View store" : undefined} className={`flex items-center rounded-xl py-2 text-sm font-medium !text-white hover:bg-white/15 ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}>
          <ExternalLink size={17} className="!text-white" /> {!collapsed && "View store"}
        </a>
        <button onClick={logout} title={collapsed ? "Log out" : undefined} className={`flex w-full items-center rounded-xl py-2 text-sm font-medium !text-white hover:bg-rose-500/30 ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}>
          <LogOut size={17} className="!text-white" /> {!collapsed && "Log out"}
        </button>
      </div>
    </nav>
  );

  const iconBtn = "grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-violet-50 hover:text-violet-700";

  return (
    <div className="admin-v2 min-h-screen bg-[#e9edf2] font-sans text-slate-900">
      {/* The storefront styles every h1–h3 with a serif display font (!important); the panel uses plain sans. */}
      <style>{ADMIN_THEME_CSS}</style>
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden vm-side shadow-[4px_0_24px_-12px_rgba(0,0,0,.5)] print:hidden md:block ${collapsed ? "w-[76px]" : "w-64"}`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        {sidebar}
      </aside>
      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden print:hidden">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => setMobileOpen(false)} />
          <aside className="vm-side absolute inset-y-0 left-0 w-72 shadow-xl" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>{sidebar}</aside>
        </div>
      )}
      <div className={`${collapsed ? "md:pl-[76px]" : "md:pl-64"} print:pl-0`}>
        <header className="sticky top-0 z-20 border-b border-slate-100 bg-white print:hidden" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <div className="flex h-14 items-center gap-1 px-2 sm:h-16 sm:gap-1.5 sm:px-4 md:px-6">
            <button onClick={() => setMobileOpen(true)} className={`${iconBtn} md:hidden`} aria-label="Open menu">
              <MenuIcon size={20} />
            </button>
            <button onClick={() => setCollapsed((c) => !c)} className={`${iconBtn} hidden md:grid`} aria-label="Toggle sidebar">
              {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            </button>
            <NewMenu perms={me.isOwner ? null : me.perms} />
            <div className="min-w-0 flex-1 sm:mx-1">
              <QuickSearch />
            </div>
            <a href="/" target="_blank" rel="noreferrer" className={`${iconBtn} hidden sm:grid`} title="View store" aria-label="View store">
              <Store size={18} />
            </a>
            <span className="mr-1 hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 xl:inline">Cash on Delivery · UAE</span>
            {seeOrders && <AppTools isOwner={me.isOwner} />}
            {seeOrders && (
              <Link href="/admin/orders?status=new" className={`${iconBtn} relative`} title={`${newOrders} new order${newOrders === 1 ? "" : "s"}`} aria-label="New orders">
                <ShoppingBag size={18} />
                {newOrders > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {newOrders > 99 ? "99+" : newOrders}
                  </span>
                )}
              </Link>
            )}
            <Link href="/admin/account" title={`${me.name}${me.isOwner ? " (owner)" : ""} — my account`} className="vm-accent-grad ml-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold uppercase ring-2 ring-violet-200 sm:grid">
              {me.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2) || "VP"}
            </Link>
          </div>
          <div className="flex h-11 items-center justify-between border-t border-slate-100 bg-white px-4 md:px-6">
            <span className="truncate text-[13px] font-bold uppercase tracking-wide text-slate-700">{heading}</span>
            <span className="hidden items-center gap-1 text-[13px] text-slate-400 sm:flex">
              <Link href={allowed("reports") ? "/admin" : "/admin/account"} className="text-slate-600 hover:text-violet-700">Home</Link>
              {crumb !== "Dashboard" && (
                <>
                  <ChevronRight size={14} />
                  {sub && current ? <Link href={current.href} className="text-slate-600 hover:text-violet-700">{crumb}</Link> : <span>{crumb}</span>}
                </>
              )}
              {sub && (
                <>
                  <ChevronRight size={14} /> <span>{sub}</span>
                </>
              )}
            </span>
          </div>
        </header>
        <main className="p-4 md:p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}

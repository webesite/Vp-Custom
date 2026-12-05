"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { useWishlist } from "@/components/wishlist/WishlistContext";

type Props = {
  sectionId: string;
  shopName: string;
  logo: { src: string; srcSet: string; width: number; widthMobile: number } | null;
  wordmark: [string, string, string] | string[];
  menu: { title: string; url: string }[];
  ctaLabel: string;
  ctaUrl: string;
  wishlistLabel: string;
};

const FALLBACK_LINKS = [
  { title: "Juul 1", url: "/collections/all" },
  { title: "Juul 2", url: "/collections/all" },
  { title: "Wholesale", url: "/collections/all" },
  { title: "About", url: "#features" },
  { title: "Contact", url: "#contact-section" },
];

/** Client half of sections/header.liquid (scroll-hide, mobile drawer, live counts). */
export function HeaderNav(p: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const { count: cartCount, openDrawer } = useCart();
  const { count: wishCount } = useWishlist();
  const links = p.menu.length ? p.menu : FALLBACK_LINKS;

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY.current && y > 50) {
        setHidden(true);
        setOpen(false);
      } else setHidden(false);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (url: string) => url !== "#" && !url.startsWith("#") && (url === pathname || (url !== "/" && pathname === url.split("?")[0]));

  return (
    <nav
      id={`header-${p.sectionId}`}
      data-scroll-hide
      className={`header-nav fixed top-6 left-1/2 w-full sm:w-[92%] max-w-7xl z-50 rounded-2xl sm:rounded-full backdrop-blur-2xl border transition-colors py-3 px-6 bg-white/75 border-zinc-200/80 shadow-[0_15px_40px_rgba(0,0,0,0.06)] text-zinc-950${hidden ? " is-hidden" : ""}`}
    >
      <div className="flex items-center justify-between h-12 relative w-full min-w-0">
        <div className="flex items-center gap-6">
          <Link href="/" className="cursor-pointer flex items-center gap-1 group select-none" aria-label={p.shopName}>
            {p.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.logo.src}
                srcSet={p.logo.srcSet}
                sizes={`${p.logo.width}px`}
                alt={p.shopName}
                loading="eager"
                className="header-logo h-auto w-auto object-contain"
                style={{ ["--logo-w" as string]: `${p.logo.width}px`, ["--logo-w-mobile" as string]: `${p.logo.widthMobile}px` }}
              />
            ) : (
              <>
                <Wordmark parts={p.wordmark} className="text-lg sm:text-xl" />
                <span className="w-1.5 h-1.5 rounded-full animate-ping bg-brand ml-3.5"></span>
              </>
            )}
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-0.5 min-w-0 overflow-hidden">
          {links.map((link, i) => {
            const active = isActive(link.url);
            return (
              <Link
                key={i}
                href={link.url}
                aria-current={active ? "page" : undefined}
                className={`relative text-sm font-extrabold tracking-wider uppercase transition-all py-2 px-3 lg:px-5 rounded-full cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-brand border border-brand shadow-sm text-white"
                    : "text-zinc-700 hover:text-brand border border-transparent hover:backdrop-blur-md hover:bg-white/40 hover:border-white/30"
                }`}
              >
                <span className="relative z-10">{link.title}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/pages/wishlist"
            data-wishlist-count-link
            className="relative p-2.5 rounded-full border transition-all cursor-pointer group bg-zinc-50 border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100"
            aria-label={p.wishlistLabel}
          >
            <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"></path>
            </svg>
            <span
              data-wishlist-count
              className={`absolute -top-1 -right-1 text-[9px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-lg bg-zinc-950 text-white shadow-zinc-950/20${wishCount === 0 ? " hidden" : ""}`}
            >
              {wishCount}
            </span>
          </Link>

          <a
            href="/cart"
            data-cart-toggle
            onClick={(e) => {
              e.preventDefault();
              openDrawer();
            }}
            className="relative p-2.5 rounded-full border transition-all cursor-pointer group bg-zinc-50 border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100"
            aria-label="Cart"
          >
            <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
              <path d="M3 6h18"></path>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <span
              data-cart-count
              className={`absolute -top-1 -right-1 text-[9px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-lg bg-zinc-950 text-white shadow-zinc-950/20${cartCount === 0 ? " hidden" : ""}`}
            >
              {cartCount}
            </span>
          </a>

          <Link
            href={p.ctaUrl}
            className="hidden lg:flex items-center gap-2 font-bold text-[10px] uppercase tracking-widest px-5 py-2.5 rounded-full cursor-pointer transition-all hover:scale-[1.03] shadow-sm whitespace-nowrap bg-zinc-950 hover:bg-brand text-white"
          >
            {p.ctaLabel}
            <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6"></path>
            </svg>
          </Link>

          <button
            type="button"
            data-menu-toggle
            aria-expanded={open}
            aria-controls={`header-drawer-${p.sectionId}`}
            onClick={() => setOpen((o) => !o)}
            className="md:hidden p-2.5 rounded-full border transition-colors cursor-pointer bg-zinc-100 border-zinc-200 text-zinc-700 hover:text-zinc-950"
            aria-label="Menu"
          >
            <svg className={`w-4 h-4${open ? " hidden" : ""}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12h16"></path>
              <path d="M4 6h16"></path>
              <path d="M4 18h16"></path>
            </svg>
            <svg className={`w-4 h-4${open ? "" : " hidden"}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18"></path>
              <path d="m6 6 12 12"></path>
            </svg>
          </button>
        </div>
      </div>

      <div
        id={`header-drawer-${p.sectionId}`}
        data-mobile-drawer
        hidden={!open}
        className="md:hidden mt-4 p-3 rounded-2xl backdrop-blur-2xl bg-white/70 border border-zinc-200/70 shadow-lg space-y-2"
      >
        {links.map((link, i) => {
          const active = isActive(link.url);
          return (
            <Link
              key={i}
              href={link.url}
              aria-current={active ? "page" : undefined}
              className={`block w-full text-left py-2 px-3 pl-3 rounded-xl text-sm font-extrabold tracking-widest uppercase transition-all cursor-pointer ${
                active
                  ? "bg-brand border border-brand shadow-sm text-white"
                  : "text-zinc-500 hover:text-brand border border-transparent hover:backdrop-blur-md hover:bg-white/40 hover:border-white/30"
              }`}
            >
              {link.title}
            </Link>
          );
        })}
        <Link
          href={p.ctaUrl}
          className="w-full text-center font-bold py-3 rounded-full text-[10px] uppercase tracking-widest block cursor-pointer transition-colors shadow-sm bg-zinc-950 hover:bg-brand text-white"
        >
          {p.ctaLabel}
        </Link>
      </div>
    </nav>
  );
}

export function Wordmark({ parts, className }: { parts: string[]; className: string }) {
  return (
    <span className={`${className} font-black tracking-wider transition-colors font-outfit`}>
      <span className="text-zinc-950 group-hover:text-brand">{parts[0]}</span>{" "}
      <span className="text-zinc-950 group-hover:text-brand">{parts[1]}</span>{" "}
      <span className="relative text-brand group-hover:text-brand/80">
        {parts[2]}
        <svg className="absolute -top-1.5 -right-3 w-3 h-5 text-brand overflow-visible" viewBox="0 0 16 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M1 23C3 18 2 15 5 11C8 7 11 5 7 1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-pulse" />
        </svg>
      </span>
    </span>
  );
}

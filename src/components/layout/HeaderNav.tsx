"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { useWishlist } from "@/components/wishlist/WishlistContext";

export type NavLink = { title: string; url: string; items: { title: string; url: string }[] };

export type MegaCard = { heading: string; label: string; title: string; button: string; url: string };

type Props = {
  sectionId: string;
  shopName: string;
  logo: { src: string; srcSet: string; width: number; widthMobile: number } | null;
  wordmark: [string, string, string] | string[];
  menu: NavLink[];
  mega: MegaCard;
  ctaLabel: string;
  ctaUrl: string;
  wishlistLabel: string;
};

const FALLBACK_LINKS: NavLink[] = [
  { title: "Pod Kits", url: "/collections/all", items: [] },
  { title: "About", url: "/pages/about-us", items: [] },
  { title: "Contact", url: "/pages/contact", items: [] },
];

const Icon = ({ d, className = "vp-hd__svg" }: { d: string[]; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((x, i) => (
      <path key={i} d={x} />
    ))}
  </svg>
);
const CHEVRON = ["m6 9 6 6 6-6"];
const ARROW = ["M5 12h14", "m12 5 7 7-7 7"];

/** Two-letter badge for a brand link ("Lost Vape" → "LV", "Uwell" → "UW"). */
function initials(title: string) {
  const words = title.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : title.slice(0, 2)).toUpperCase();
}

/** Client half of the header section: scroll-hide, mega menu, mobile drawer, live counts. */
export function HeaderNav(p: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mega, setMega] = useState<number | null>(null);
  const [sub, setSub] = useState<number | null>(null);
  const lastY = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
        setMega(null);
      } else setHidden(false);
      lastY.current = y;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMega(null);
        setOpen(false);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
    setMega(null);
  }, [pathname]);

  const path = (url: string) => url.split(/[?#]/)[0];
  const isActive = (l: { url: string; items?: { url: string }[] }) =>
    !l.url.startsWith("#") && (path(l.url) === pathname || (l.items ?? []).some((c) => path(c.url) === pathname));

  const hoverAt = useRef(0);
  const openMega = (i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMega((m) => {
      if (m !== i) hoverAt.current = Date.now();
      return i;
    });
  };
  // a click right after hover-open keeps it open (mouse users); otherwise it toggles (touch, keyboard)
  const clickMega = (i: number) => setMega((m) => (m === i && Date.now() - hoverAt.current > 400 ? null : i));
  const closeMegaSoon = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(null), 160);
  };

  const megaLink = mega !== null ? links[mega] : null;

  return (
    <>
    {/* pages leave ~96px for the floating header; this keeps a gap below the taller pill */}
    <div className="vp-hd-spacer" aria-hidden="true" />
    <nav
      id={`header-${p.sectionId}`}
      data-scroll-hide
      className={`header-nav vp-hd fixed top-6 left-1/2 w-full sm:w-[92%] max-w-7xl z-50${hidden ? " is-hidden" : ""}${open ? " is-open" : ""}`}
      onMouseLeave={closeMegaSoon}
    >
      <div className="vp-hd__bar">
        <Link href="/" className="vp-hd__brand group" aria-label={p.shopName}>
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
            <Wordmark parts={p.wordmark} className="text-lg sm:text-xl" />
          )}
        </Link>

        <ul className="vp-hd__links">
          {links.map((link, i) => {
            const active = isActive(link);
            const hasMega = link.items.length > 0;
            if (!hasMega) {
              return (
                <li key={i}>
                  <Link href={link.url} aria-current={active ? "page" : undefined} className={`vp-hd__link${active ? " is-active" : ""}`} onMouseEnter={() => setMega(null)}>
                    {link.title}
                  </Link>
                </li>
              );
            }
            return (
              <li key={i} onMouseEnter={() => openMega(i)}>
                <button
                  type="button"
                  className={`vp-hd__link${active ? " is-active" : ""}${mega === i ? " is-hover" : ""}`}
                  aria-expanded={mega === i}
                  aria-controls={`header-mega-${p.sectionId}`}
                  onClick={() => clickMega(i)}
                >
                  {link.title}
                  <Icon d={CHEVRON} className="vp-hd__chev" />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="vp-hd__actions">
          <Link href="/pages/wishlist" data-wishlist-count-link className="vp-hd__icon" aria-label={p.wishlistLabel}>
            <Icon d={["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"]} />
            <span data-wishlist-count className="vp-hd__count" hidden={wishCount === 0}>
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
            className="vp-hd__icon"
            aria-label="Cart"
          >
            <Icon d={["M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z", "M3 6h18", "M16 10a4 4 0 0 1-8 0"]} />
            <span data-cart-count className="vp-hd__count" hidden={cartCount === 0}>
              {cartCount}
            </span>
          </a>

          {p.ctaLabel && (
            <Link href={p.ctaUrl} className="vp-hd__cta">
              {p.ctaLabel}
              <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
            </Link>
          )}

          <button
            type="button"
            data-menu-toggle
            aria-expanded={open}
            aria-controls={`header-drawer-${p.sectionId}`}
            onClick={() => setOpen((o) => !o)}
            className="vp-hd__icon vp-hd__burger"
            aria-label={open ? "Close menu" : "Menu"}
          >
            <Icon d={open ? ["M18 6 6 18", "m6 6 12 12"] : ["M4 7h16", "M4 12h16", "M4 17h10"]} />
          </button>
        </div>
      </div>

      {/* desktop mega menu: the sub-links of the hovered menu item (admin → Menus) */}
      <div
        id={`header-mega-${p.sectionId}`}
        className={`vp-hd__mega${megaLink ? " is-open" : ""}`}
        onMouseEnter={() => mega !== null && openMega(mega)}
        hidden={!megaLink}
      >
        {megaLink && (
          <div className="vp-hd__mega-inner">
            <div className="vp-hd__mega-main">
              <p className="vp-hd__cap">{p.mega.heading || megaLink.title}</p>
              <ul className="vp-hd__grid">
                {megaLink.items.map((c, j) => (
                  <li key={j}>
                    <Link href={c.url} className={`vp-hd__item${path(c.url) === pathname ? " is-active" : ""}`}>
                      <span className="vp-hd__badge" aria-hidden="true">
                        {initials(c.title)}
                      </span>
                      <span className="vp-hd__item-title">{c.title}</span>
                      <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm vp-hd__item-arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
              {!megaLink.url.startsWith("#") && (
                <Link href={megaLink.url} className="vp-hd__all">
                  View all {megaLink.title}
                  <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
                </Link>
              )}
            </div>
            {p.mega.title && (
              <Link href={p.mega.url} className="vp-hd__card">
                <span>
                  {p.mega.label && <span className="vp-hd__card-label">{p.mega.label}</span>}
                  <span className="vp-hd__card-title">{p.mega.title}</span>
                </span>
                {p.mega.button && (
                  <span className="vp-hd__card-btn">
                    {p.mega.button}
                    <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
                  </span>
                )}
              </Link>
            )}
          </div>
        )}
      </div>

      {/* mobile drawer */}
      <div id={`header-drawer-${p.sectionId}`} data-mobile-drawer hidden={!open} className="vp-hd__drawer">
        <ul>
          {links.map((link, i) => {
            const active = isActive(link);
            if (!link.items.length) {
              return (
                <li key={i}>
                  <Link href={link.url} aria-current={active ? "page" : undefined} className={`vp-hd__row${active ? " is-active" : ""}`}>
                    {link.title}
                    <Icon d={["m9 18 6-6-6-6"]} className="vp-hd__svg vp-hd__svg--sm vp-hd__row-icon" />
                  </Link>
                </li>
              );
            }
            const expanded = sub === i;
            return (
              <li key={i}>
                <button type="button" className={`vp-hd__row${active || expanded ? " is-active" : ""}`} aria-expanded={expanded} onClick={() => setSub(expanded ? null : i)}>
                  {link.title}
                  <Icon d={CHEVRON} className={`vp-hd__svg vp-hd__svg--sm vp-hd__row-icon${expanded ? " is-up" : ""}`} />
                </button>
                {expanded && (
                  <div className="vp-hd__subgrid">
                    {link.items.map((c, j) => (
                      <Link key={j} href={c.url} className="vp-hd__chip">
                        {c.title}
                      </Link>
                    ))}
                    {!link.url.startsWith("#") && (
                      <Link href={link.url} className="vp-hd__chip vp-hd__chip--all">
                        View all
                      </Link>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {p.ctaLabel && (
          <Link href={p.ctaUrl} className="vp-hd__cta vp-hd__cta--block">
            {p.ctaLabel}
            <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
          </Link>
        )}
      </div>
    </nav>
    </>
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

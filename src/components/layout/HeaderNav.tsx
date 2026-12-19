"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/components/cart/CartContext";
import { useWishlist } from "@/components/wishlist/WishlistContext";
import { HeaderSearch } from "./HeaderSearch";

export type NavLink = { title: string; url: string; items: { title: string; url: string; logo?: string }[] };

export type MegaCard = { heading: string; label: string; title: string; subtitle?: string; button: string; url: string; images?: string[] };

export type MegaCategory = { title: string; url: string; sub: string; image: string; icon?: string };

type Props = {
  sectionId: string;
  shopName: string;
  logo: { src: string; srcSet: string; width: number; widthMobile: number } | null;
  wordmark: [string, string, string] | string[];
  menu: NavLink[];
  mega: MegaCard;
  megaCategories?: MegaCategory[];
  ctaLabel: string;
  ctaUrl: string;
  wishlistLabel: string;
  /** Contact shortcuts in the mobile menu (footer WhatsApp link, contact page phone). */
  whatsapp?: string;
  phone?: string;
  hours?: string;
  /** Slim strip of delivery / payment points under the menu (Admin → Theme → Header). */
  usp?: { icon: string; title: string; text: string }[];
};
const SEARCH = ["m21 21-4.3-4.3", "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"];
const HEART = ["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"];
const CHAT = ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"];
const PHONE = ["M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"];
const USP_ICONS: Record<string, string[]> = {
  truck: ["M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2", "M15 18H9", "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14", "M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"],
  cash: ["M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z", "M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", "M6 12h.01M18 12h.01"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"],
  chat: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"],
  shield: ["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z", "m9 12 2 2 4-4"],
  tag: ["M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42Z", "M7.5 8a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1Z"],
};
const USER = ["M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"];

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
  const [searching, setSearching] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  // computer (1024px+): search opens inside the header bar instead of a second box under the menu
  const [desk, setDesk] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesk(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const usp = (p.usp ?? []).filter((u) => u.title || u.text);
  // the strip makes the fixed header taller at the top of the page: push the page down by the same amount
  useEffect(() => {
    document.body.classList.toggle("vp-has-usp", usp.length > 0);
    document.body.classList.add("vp-hd2");
    return () => document.body.classList.remove("vp-has-usp", "vp-hd2");
  }, [usp.length]);
  const [mega, setMega] = useState<number | null>(null);
  const [moreBrands, setMoreBrands] = useState(false);
  const [moreCats, setMoreCats] = useState(false);
  const [sub, setSub] = useState<number | null>(null);
  const lastY = useRef(0);
  const searchingRef = useRef(false);
  searchingRef.current = searching;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { count: cartCount, openDrawer } = useCart();
  const { count: wishCount } = useWishlist();
  const links = p.menu.length ? p.menu : FALLBACK_LINKS;

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 40);
      if (y > lastY.current && y > 50 && !searchingRef.current) {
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
        setSearching(false);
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
    setSearching(false);
  }, [pathname]);
  const openSearch = () => {
    setOpen(false);
    setMega(null);
    setSearching((x) => !x);
  };
  // brand links from the menu (e.g. Pod Kits → Vaporesso, OXVA…) as search shortcuts
  const popular = (links.find((l) => l.items.length) ?? { items: [] }).items.slice(0, 8);
  const waHref = p.whatsapp && /^https:\/\//.test(p.whatsapp) ? p.whatsapp : "";
  const telHref = p.phone ? `tel:${p.phone.replace(/[^+\d]/g, "")}` : "";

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
  const CAT_LIMIT = 4;
  const BRAND_LIMIT = 6;
  const cats = p.megaCategories ?? [];
  const brands = megaLink?.items ?? [];
  // Collapse again whenever the menu closes or another item opens.
  useEffect(() => {
    setMoreBrands(false);
    setMoreCats(false);
  }, [mega]);

  return (
    <>
    {/* pages leave ~96px for the floating header; this keeps a gap below the taller pill */}
    <div className="vp-hd-spacer" aria-hidden="true" />
    <nav
      id={`header-${p.sectionId}`}
      data-scroll-hide
      className={`header-nav vp-hd fixed top-6 left-1/2 w-full sm:w-[92%] max-w-7xl z-50${hidden ? " is-hidden" : ""}${searching ? " is-open" : ""}${atTop ? "" : " is-scrolled"}`}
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

        {searching && desk ? (
          <div className="vp-hd__dsearch-slot">
            <HeaderSearch inline onClose={() => setSearching(false)} popular={popular} />
          </div>
        ) : (
          <button type="button" className="vp-hd__dsearch" onClick={openSearch} aria-label="Search">
            <span>Search for products, brands…</span>
            <span className="vp-hd__msearch-go" aria-hidden="true">
              <Icon d={SEARCH} className="vp-hd__svg" />
            </span>
          </button>
        )}

        <ul className="vp-hd__links">
          <li className="vp-hd__home">
            <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={`vp-hd__link${pathname === "/" ? " is-active" : ""}`} onMouseEnter={() => setMega(null)}>
              Home
            </Link>
          </li>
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
          {telHref && (
            <a href={telHref} className="vp-hd__phone">
              <Icon d={PHONE} className="vp-hd__svg vp-hd__svg--sm" />
              <span>{p.phone}</span>
            </a>
          )}
          <button type="button" className={`vp-hd__icon vp-hd__sbtn${searching ? " is-on" : ""}`} aria-label="Search" aria-expanded={searching} onClick={openSearch}>
            <Icon d={SEARCH} />
          </button>
          <Link href="/account" className="vp-hd__icon vp-hd__wish" aria-label="My account">
            <Icon d={USER} />
          </Link>
          <Link href="/pages/wishlist" data-wishlist-count-link className="vp-hd__icon vp-hd__wish" aria-label={p.wishlistLabel}>
            <Icon d={HEART} />
            <span data-wishlist-count className="vp-hd__count" hidden={wishCount === 0}>
              {wishCount}
            </span>
          </Link>

          <Link href="/account" className="vp-hd__icon vp-hd__macct" aria-label="My account">
            <Icon d={USER} />
          </Link>
          <a
            href="/cart"
            data-cart-toggle
            data-cart-btn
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
            onClick={() => {
              setSearching(false);
              setOpen((o) => !o);
            }}
            className="vp-hd__icon vp-hd__burger"
            aria-label={open ? "Close menu" : "Menu"}
          >
            <Icon d={open ? ["M18 6 6 18", "m6 6 12 12"] : ["M4 7h16", "M4 12h16", "M4 17h10"]} />
          </button>
        </div>
      </div>

      {/* phones: second row with wishlist and an always-visible search bar */}
      {!searching && !open && (
        <div className="vp-hd__mrow">
          <button type="button" className="vp-hd__msearch" onClick={openSearch}>
            <Icon d={SEARCH} className="vp-hd__svg vp-hd__svg--sm" />
            <span>Search pod kits, brands…</span>
            <span className="vp-hd__msearch-go" aria-hidden="true">
              <Icon d={SEARCH} className="vp-hd__svg vp-hd__svg--sm" />
            </span>
          </button>
        </div>
      )}

      {usp.length > 0 && !searching && !open && (
        <ul className={`vp-usp vp-usp--${usp.length}`} aria-label="Delivery and payment">
          {usp.map((u, i) => (
            <li key={i} className="vp-usp__item" style={{ ["--i" as string]: i }}>
              <Icon d={USP_ICONS[u.icon] ?? USP_ICONS.truck} className="vp-usp__ic" />
              <span>
                {u.title && <b>{u.title}</b>} {u.text}
              </span>
            </li>
          ))}
        </ul>
      )}

      {searching && !desk && <HeaderSearch onClose={() => setSearching(false)} popular={popular} />}

      {/* desktop mega menu: the sub-links of the hovered menu item (admin → Menus) */}
      <div
        id={`header-mega-${p.sectionId}`}
        className={`vp-hd__mega${megaLink ? " is-open" : ""}`}
        onMouseEnter={() => mega !== null && openMega(mega)}
        hidden={!megaLink}
      >
        {megaLink && (
          <div className="vp-hd__mega-inner vp-mg">
            {(p.megaCategories?.length ?? 0) > 0 && (
              <div className="vp-mg__col vp-mg__col--cats">
                <p className="vp-mg__cap">1. Choose category</p>
                <ul className="vp-mg__cats">
                  {(moreCats ? cats : cats.slice(0, cats.length > CAT_LIMIT ? CAT_LIMIT - 1 : CAT_LIMIT)).map((c) => (
                    <li key={c.url}>
                      <Link href={c.url} className={`vp-mg__cat${path(c.url) === pathname ? " is-active" : ""}`}>
                        <span className="vp-mg__thumb" aria-hidden="true">
                          {c.image ? (
                            <img src={c.image} alt="" loading="lazy" />
                          ) : (
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: c.icon ?? "" }} />
                          )}
                        </span>
                        <span className="vp-mg__txt">
                          <span className="vp-mg__name">{c.title}</span>
                          <span className="vp-mg__sub">{c.sub}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {cats.length > CAT_LIMIT && (
                    <li>
                      <button type="button" className="vp-mg__more vp-mg__more--cat" onClick={() => setMoreCats((v) => !v)} aria-expanded={moreCats}>
                        {moreCats ? "Show less" : `+${cats.length - (CAT_LIMIT - 1)} more`}
                      </button>
                    </li>
                  )}
                </ul>
                {!megaLink.url.startsWith("#") && (
                  <Link href={megaLink.url} className="vp-mg__all">
                    View all {megaLink.title}
                    <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
                  </Link>
                )}
              </div>
            )}
            <div className="vp-mg__col vp-mg__col--brands">
              <p className="vp-mg__cap">{(p.megaCategories?.length ?? 0) > 0 ? "2. " : ""}{p.mega.heading || "Popular brands"}</p>
              <ul className="vp-mg__brands">
                {(moreBrands ? brands : brands.slice(0, brands.length > BRAND_LIMIT ? BRAND_LIMIT - 1 : BRAND_LIMIT)).map((c, j) => (
                  <li key={j}>
                    <Link href={c.url} className={`vp-mg__brand${path(c.url) === pathname ? " is-active" : ""}`}>
                      <span className="vp-mg__logo" aria-hidden="true">
                        {c.logo ? <img src={c.logo} alt="" loading="lazy" /> : initials(c.title)}
                      </span>
                      <span className="vp-mg__name">{c.title}</span>
                    </Link>
                  </li>
                ))}
                {brands.length > BRAND_LIMIT && (
                  <li>
                    <button type="button" className="vp-mg__more" onClick={() => setMoreBrands((v) => !v)} aria-expanded={moreBrands}>
                      {moreBrands ? "Show less" : `+${brands.length - (BRAND_LIMIT - 1)} more brands`}
                      <Icon d={CHEVRON} className={`vp-hd__svg vp-hd__svg--sm vp-mg__more-ic${moreBrands ? " is-up" : ""}`} />
                    </button>
                  </li>
                )}
              </ul>
              <Link href={megaLink.url.startsWith("#") ? "/collections/pod-systems" : megaLink.url} className="vp-mg__all">
                See all brands
                <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
              </Link>
            </div>
            {p.mega.title && (
              <div className="vp-mg__col vp-mg__col--card">
                <p className="vp-mg__cap">{(p.megaCategories?.length ?? 0) > 0 ? "3. " : ""}Best seller</p>
                <Link href={p.mega.url} className="vp-mg__card">
                  <span className="vp-mg__card-txt">
                    {p.mega.label && <span className="vp-mg__pill">{p.mega.label}</span>}
                    <span className="vp-mg__card-title">{p.mega.title}</span>
                    <span className="vp-mg__card-sub">{p.mega.subtitle || "The most popular and reliable pod systems"}</span>
                    {p.mega.button && (
                      <span className="vp-mg__card-btn">
                        {p.mega.button}
                        <Icon d={ARROW} className="vp-hd__svg vp-hd__svg--sm" />
                      </span>
                    )}
                  </span>
                  {(p.mega.images?.length ?? 0) > 0 && (
                    <span className="vp-mg__card-imgs" aria-hidden="true">
                      {p.mega.images!.slice(0, 2).map((src, k) => (
                        <img key={k} src={src} alt="" />
                      ))}
                    </span>
                  )}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

    </nav>
    {mounted &&
      createPortal(
        <div id={`header-drawer-${p.sectionId}`} data-mobile-drawer className={`vp-mm${open ? " is-open" : ""}`} aria-hidden={!open} inert={!open}>
          <button type="button" className="vp-mm__scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="vp-mm__panel" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="vp-mm__head">
              <span>MENU</span>
              <button type="button" className="vp-mm__close" onClick={() => setOpen(false)} aria-label="Close menu">
                <Icon d={["M18 6 6 18", "m6 6 12 12"]} />
              </button>
            </div>
            <div className="vp-mm__body">
              <ul className="vp-mm__list">
                {!links.some((l) => l.url === "/") && (
                  <li>
                    <Link href="/" className="vp-mm__bar">Home</Link>
                  </li>
                )}
                {links.map((link, i) => {
                  const active = isActive(link);
                  if (!link.items.length)
                    return (
                      <li key={i}>
                        <Link href={link.url} aria-current={active ? "page" : undefined} className={`vp-mm__bar${active ? " is-active" : ""}`}>
                          {link.title}
                        </Link>
                      </li>
                    );
                  const expanded = sub === i;
                  return (
                    <li key={i}>
                      <button type="button" className={`vp-mm__bar${active ? " is-active" : ""}`} aria-expanded={expanded} onClick={() => setSub(expanded ? null : i)}>
                        {link.title}
                        <Icon d={CHEVRON} className={`vp-hd__svg vp-hd__svg--sm vp-mm__chev${expanded ? " is-up" : ""}`} />
                      </button>
                      {expanded && (
                        <ul className="vp-mm__sub">
                          {link.items.map((c, j) => (
                            <li key={j}>
                              <Link href={c.url} className={path(c.url) === pathname ? "is-current" : ""}>{c.title}</Link>
                            </li>
                          ))}
                          {!link.url.startsWith("#") && (
                            <li>
                              <Link href={link.url} className="vp-mm__all">View all {link.title}</Link>
                            </li>
                          )}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="vp-mm__extra">
                <div className="vp-mm__acct">
                  <Link href="/account" className="vp-mm__acct-main">
                    <span className="vp-mm__acct-ico"><Icon d={USER} /></span>
                    <span>
                      <strong>My account</strong>
                      <small>Sign in · track orders</small>
                    </span>
                  </Link>
                  <Link href="/pages/wishlist" className="vp-mm__acct-wish" aria-label={`Wishlist${wishCount ? ` (${wishCount})` : ""}`}>
                    <Icon d={HEART} />
                    {wishCount > 0 && <span className="vp-mm__badge">{wishCount}</span>}
                  </Link>
                </div>
                {(waHref || telHref) && (
                  <div className="vp-mm__help">
                    {waHref && (
                      <a href={waHref} target="_blank" rel="noopener noreferrer" className="vp-mm__pill vp-mm__pill--wa">
                        <Icon d={CHAT} className="vp-hd__svg vp-hd__svg--sm" />
                        WhatsApp
                      </a>
                    )}
                    {telHref && (
                      <a href={telHref} className="vp-mm__pill">
                        <Icon d={PHONE} className="vp-hd__svg vp-hd__svg--sm" />
                        Call us
                      </a>
                    )}
                  </div>
                )}
                {p.hours && <p className="vp-mm__hours">Open {p.hours}</p>}
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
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

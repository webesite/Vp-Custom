"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type BannerSlide = {
  id: string; eyebrow: string; title: string; subtitle: string; specs: string; button: string; url: string; price: string;
  accent: string; alt: string; desktop: { src: string; srcSet: string }; mobile: { src: string; srcSet: string };
};

/** Cross-fading banner slider: autoplay (paused on hover, focus and hidden tabs), dots, arrows, swipe and arrow keys. */
export function BannerHeroClient({ slides, autoplay, interval }: { slides: BannerSlide[]; autoplay: boolean; interval: number }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);

  useEffect(() => {
    if (!autoplay || paused || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState === "visible") go(active + 1);
    }, interval * 1000);
    return () => window.clearTimeout(t);
  }, [active, autoplay, paused, interval, n, go]);

  return (
    <div
      className="vp-bh__stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      {slides.map((sl, i) => {
        const H = i === 0 ? "h1" : "h2";
        const on = i === active;
        return (
          <div
            key={sl.id}
            className={`vp-bh__slide${on ? " is-active" : ""}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${n}`}
            aria-hidden={!on}
            style={{ ["--bh-accent" as string]: sl.accent }}
          >
            <picture className="vp-bh__pic">
              <source media="(max-width: 767px)" srcSet={sl.mobile.srcSet} sizes="100vw" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sl.desktop.src}
                srcSet={sl.desktop.srcSet}
                sizes="100vw"
                alt={sl.alt}
                width={1920}
                height={760}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                decoding={i === 0 ? "sync" : "async"}
              />
            </picture>
            <div className="vp-bh__copy">
              {sl.eyebrow && <span className="vp-bh__eyebrow">{sl.eyebrow}</span>}
              {sl.title && <H className="vp-bh__title">{sl.title}</H>}
              {sl.subtitle && <p className="vp-bh__sub">{sl.subtitle}</p>}
              {sl.specs && <p className="vp-bh__specs">{sl.specs}</p>}
              {(sl.button || sl.price) && (
                <div className="vp-bh__cta">
                  {sl.button && (
                    <Link href={sl.url} className="vp-bh__btn" tabIndex={on ? 0 : -1}>
                      {sl.button}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                    </Link>
                  )}
                  {sl.price && <span className="vp-bh__price">{sl.price}</span>}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {n > 1 && (
        <>
          <button type="button" className="vp-bh__arrow vp-bh__arrow--prev" aria-label="Previous slide" onClick={() => go(active - 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button type="button" className="vp-bh__arrow vp-bh__arrow--next" aria-label="Next slide" onClick={() => go(active + 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
          <div className="vp-bh__dots" role="tablist" aria-label="Choose slide">
            {slides.map((sl, i) => (
              <button
                key={sl.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={sl.title || `Slide ${i + 1}`}
                className={`vp-bh__dot${i === active ? " is-active" : ""}`}
                onClick={() => go(i)}
              >
                {i === active && autoplay && !paused && <span style={{ animationDuration: `${interval}s` }} />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

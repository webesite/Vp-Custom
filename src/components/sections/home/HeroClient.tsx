"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

export type HeroSlide = {
  id: string; badge: string; title: string; subtitle: string; accent: string; desc: string;
  cta: string; ctaUrl: string; finish: string; specs: { label: string; value: string }[];
  /** Product photo (already a resolved URL). */
  image?: string;
};

/** Promo card beside the slider. */
export type HeroSide = { id: string; eyebrow: string; title: string; text: string; cta: string; url: string; image: string; tone: "light" | "brand" };

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
);

/**
 * Split hero: a large slider card (copy, product photo, key specs, numbered slide nav)
 * next to two stacked promo cards.
 */
export function HeroClient({ sectionId, slides, sides = [], autoplay, interval, fullLabel, fullUrl }: { sectionId: string; slides: HeroSlide[]; sides?: HeroSide[]; autoplay: boolean; interval: number; fullLabel: string; fullUrl: string; backgroundWord?: string }) {
  const total = slides.length;
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  if (!total) return null;

  const go = (i: number) => setCur(((i % total) + total) % total);
  const playing = autoplay && total > 1;

  return (
    <section id={`hero-${sectionId}`} className={`vp-hero${sides.length ? "" : " vp-hero--solo"}`} style={{ "--hero-interval": `${interval}ms` } as CSSProperties}>
      <div className="vp-hero__layout">
        <div className="vp-hero__main" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="vp-hero__slides">
            {slides.map((b, i) => {
              const H = i === 0 ? "h1" : "h2";
              const on = i === cur;
              const specs = b.specs.filter((sp) => sp.value).slice(0, 2);
              return (
                <div key={b.id} className={`vp-hero__slide${on ? " is-active" : ""}`} aria-hidden={!on}>
                  <div className="vp-hero__copy">
                    {b.badge && (
                      <span className="vp-hero__badge">
                        <span className="vp-hero__badge-dot" aria-hidden="true" />
                        {b.badge}
                      </span>
                    )}
                    <H className="vp-hero__title">
                      {b.title}
                      {b.subtitle && <span className="vp-hero__subtitle">{b.subtitle}</span>}
                    </H>
                    {b.desc && <p className="vp-hero__desc" dangerouslySetInnerHTML={{ __html: b.desc }} />}
                    {specs.length > 0 && (
                      <dl className="vp-hero__stats">
                        {specs.map((sp, j) => (
                          <div key={j} className="vp-hero__stat">
                            <dd>{sp.value}</dd>
                            <dt>{sp.label}</dt>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className="vp-hero__ctas">
                      <Link href={b.ctaUrl} className="vp-hero__btn" tabIndex={on ? undefined : -1}>
                        {b.cta}
                        <Arrow />
                      </Link>
                      {fullLabel && (
                        <Link href={fullUrl} className="vp-hero__link" tabIndex={on ? undefined : -1}>{fullLabel}</Link>
                      )}
                    </div>
                  </div>
                  {b.image && (
                    <div className="vp-hero__media">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.image} alt={`${b.title} ${b.subtitle}`.trim()} width={840} height={840} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {total > 1 && (
            <div className="vp-hero__nav">
              {slides.map((b, i) => (
                <button key={b.id} type="button" className={`vp-hero__step${i === cur ? " is-active" : ""}`} onClick={() => go(i)} aria-label={`Show ${`${b.title} ${b.subtitle}`.trim()}`} aria-current={i === cur}>
                  <span className="vp-hero__step-bar">
                    {i === cur && (
                      <span
                        key={cur}
                        className={playing ? "is-running" : "is-full"}
                        style={{ animationPlayState: paused ? "paused" : "running" }}
                        onAnimationEnd={() => go(cur + 1)}
                      />
                    )}
                  </span>
                  <span className="vp-hero__step-num">{String(i + 1).padStart(2, "0")}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {sides.length > 0 && (
          <div className="vp-hero__side">
            {sides.map((c) => (
              <Link key={c.id} href={c.url} className={`vp-hero__card vp-hero__card--${c.tone}`}>
                <div className="vp-hero__card-copy">
                  {c.eyebrow && <span className="vp-hero__card-eyebrow">{c.eyebrow}</span>}
                  <h3 className="vp-hero__card-title">{c.title}</h3>
                  {c.text && <p className="vp-hero__card-text">{c.text}</p>}
                  <span className="vp-hero__card-btn">
                    {c.cta}
                    <Arrow />
                  </span>
                </div>
                {c.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="vp-hero__card-img" src={c.image} alt="" width={300} height={300} loading="eager" />
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

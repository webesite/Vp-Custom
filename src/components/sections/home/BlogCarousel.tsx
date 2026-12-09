"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { imageUrl } from "@/lib/theme/settings";
import type { BlogCardData } from "./BlogCard";

const Icon = {
  prev: <path d="m15 18-6-6 6-6" />,
  next: <path d="m9 18 6-6-6-6" />,
  arrow: <path d="M5 12h14M12 5l7 7-7 7" />,
  play: <path d="m6 3 14 9-14 9V3z" />,
  pause: <path d="M14 4h4v16h-4zM6 4h4v16H6z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  cal: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
};
const Svg = ({ d, size = 16 }: { d: keyof typeof Icon; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {Icon[d]}
  </svg>
);

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 3D blog carousel: the active article in front, its neighbours turned in on each side.
 * Arrows, dots, side-card clicks, swipe and keyboard all move it; optional auto-rotate pauses on hover.
 */
export function BlogCarousel({
  posts,
  author,
  head,
  labels,
}: {
  posts: BlogCardData[];
  author: string;
  head: { eyebrow: string; heading: string; sub: string; viewAllUrl: string; viewAllLabel: string };
  labels: { featured: string; recommended: string; read: string; playing: string; paused: string; hint: string };
}) {
  const n = posts.length;
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(false);
  const hovered = useRef(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);
  const next = useCallback(() => setActive((a) => (a + 1) % n), [n]);
  const prev = useCallback(() => setActive((a) => (a - 1 + n) % n), [n]);

  useEffect(() => {
    if (!auto || n < 2) return;
    const t = setInterval(() => {
      if (!hovered.current) next();
    }, 4500);
    return () => clearInterval(t);
  }, [auto, n, next]);

  if (!n) return null;

  return (
    <div className="vp-bc">
      <header className="vp-bc__head">
        <div>
          {head.eyebrow && (
            <span className="vp-bc__eyebrow">
              <i />
              {head.eyebrow}
            </span>
          )}
          <h2 className="vp-bc__h2">
            {head.heading.split(/(&)/).map((part, i) => (part === "&" ? <em key={i}>&amp;</em> : part))}
          </h2>
          {head.sub && <p className="vp-bc__sub" dangerouslySetInnerHTML={{ __html: head.sub }} />}
        </div>
        <div className="vp-bc__actions">
          {n > 1 && (
            <button type="button" className={`vp-bc__auto${auto ? " is-on" : ""}`} onClick={() => setAuto((v) => !v)} aria-pressed={auto}>
              <Svg d={auto ? "pause" : "play"} size={13} />
              <span>{auto ? labels.playing : labels.paused}</span>
            </button>
          )}
          {head.viewAllLabel && (
            <Link href={head.viewAllUrl} className="vp-bc__all">
              <span>{head.viewAllLabel}</span>
              <Svg d="arrow" size={16} />
            </Link>
          )}
        </div>
      </header>

      <div
        className="vp-bc__stage"
        onMouseEnter={() => (hovered.current = true)}
        onMouseLeave={() => (hovered.current = false)}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") next();
          if (e.key === "ArrowLeft") prev();
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Blog articles"
      >
        {n > 1 && (
          <>
            <button type="button" className="vp-bc__nav vp-bc__nav--prev" onClick={prev} aria-label="Previous article">
              <Svg d="prev" size={22} />
            </button>
            <button type="button" className="vp-bc__nav vp-bc__nav--next" onClick={next} aria-label="Next article">
              <Svg d="next" size={22} />
            </button>
          </>
        )}

        <div className="vp-bc__track">
          {posts.map((p, i) => {
            let diff = i - active;
            if (diff > n / 2) diff -= n;
            if (diff < -n / 2) diff += n;
            const pos = diff === 0 ? "active" : diff === -1 ? "prev" : diff === 1 ? "next" : diff < 0 ? "far-prev" : "far-next";
            const isActive = pos === "active";
            return (
              <article
                key={p.url + i}
                className={`vp-bc__card is-${pos}`}
                aria-hidden={!isActive}
                onClick={() => !isActive && go(i)}
              >
                <div className="vp-bc__media">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(p.image.url, 900)} alt={p.image.alt || p.title} loading={Math.abs(diff) <= 1 ? "eager" : "lazy"} />
                  ) : (
                    <div className="vp-bc__noimg" />
                  )}
                  <div className="vp-bc__shade" />
                  {p.category && <span className="vp-bc__cat">{p.category}</span>}
                  {p.readLabel && (
                    <span className="vp-bc__read">
                      <Svg d="clock" size={11} /> {p.readLabel}
                    </span>
                  )}
                  <div className="vp-bc__meta">
                    {p.date && (
                      <span>
                        <Svg d="cal" size={12} /> {p.date}
                      </span>
                    )}
                    {author && <span className="vp-bc__by">By {author}</span>}
                  </div>
                </div>
                <div className="vp-bc__body">
                  <div>
                    <span className="vp-bc__kicker">{isActive ? labels.featured : labels.recommended}</span>
                    <h3 className="vp-bc__title">
                      {isActive ? <Link href={p.url}>{p.title}</Link> : p.title}
                    </h3>
                    {p.excerpt && <p className="vp-bc__excerpt">{p.excerpt}</p>}
                  </div>
                  <div className="vp-bc__foot">
                    <span className="vp-bc__count">
                      Article {pad(i + 1)} / {pad(n)}
                    </span>
                    <Link href={p.url} className="vp-bc__cta" tabIndex={isActive ? 0 : -1} onClick={(e) => !isActive && e.preventDefault()}>
                      <span>{labels.read}</span>
                      <i>
                        <Svg d="arrow" size={13} />
                      </i>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {n > 1 && (
        <div className="vp-bc__dots">
          <div>
            {posts.map((p, i) => (
              <button
                key={i}
                type="button"
                className={i === active ? "is-on" : ""}
                onClick={() => go(i)}
                aria-label={`Go to article ${i + 1}: ${p.title}`}
              />
            ))}
          </div>
          <span>
            {labels.hint} • {active + 1} of {n}
          </span>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BlogCard, type BlogCardData } from "./BlogCard";

/** Blog slider with lazy "load next page" (blog-section.liquid JS). */
export function BlogSlider({ sectionId, initial, blogHandle, perLoad, nextCursor }: { sectionId: string; initial: BlogCardData[]; blogHandle: string; perLoad: number; nextCursor: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [cards, setCards] = useState(initial);
  const [cursor, setCursor] = useState<string | null>(nextCursor);
  const [busy, setBusy] = useState(false);
  const [arrows, setArrows] = useState({ prev: true, next: false });
  const loading = useRef<Promise<boolean> | null>(null);

  const gap = () => (track.current ? parseFloat(getComputedStyle(track.current).columnGap) || 0 : 0);
  const step = () => {
    const t = track.current!;
    const card = t.querySelector(".blog-slider-card");
    return card ? card.getBoundingClientRect().width + gap() : t.clientWidth;
  };
  const sentinel = () => track.current?.querySelector<HTMLElement>("[data-blog-sentinel]") ?? null;
  const atStart = () => (track.current?.scrollLeft ?? 0) <= 4;
  const atEnd = () => {
    const t = track.current!;
    let limit = t.scrollWidth - t.clientWidth;
    const m = sentinel();
    if (m) limit -= m.offsetWidth + gap();
    return t.scrollLeft >= limit - 4;
  };
  const nearEnd = () => {
    const t = track.current!;
    return t.scrollWidth - t.clientWidth - t.scrollLeft <= t.clientWidth * 1.5;
  };
  const updateArrows = useCallback(() => {
    if (!track.current) return;
    setArrows({ prev: atStart(), next: atEnd() && !cursor });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  const loadMore = useCallback((): Promise<boolean> => {
    if (loading.current) return loading.current;
    if (!cursor || !blogHandle) return Promise.resolve(false);
    setBusy(true);
    loading.current = fetch(`/api/blog-articles?blog=${encodeURIComponent(blogHandle)}&first=${perLoad}&after=${encodeURIComponent(cursor)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { articles: (BlogCardData & { readMinutes: number })[]; nextCursor: string | null }) => {
        let added = 0;
        setCards((prev) => {
          const seen = new Set(prev.map((c) => c.url));
          const fresh = j.articles.filter((a) => !seen.has(a.url)).map((a) => ({ ...a, readLabel: `${a.readMinutes} min read` }));
          added = fresh.length;
          return [...prev, ...fresh];
        });
        setCursor(j.nextCursor && j.articles.length ? j.nextCursor : null);
        return j.articles.length > 0 || added > 0;
      })
      .catch((e) => {
        console.warn("Blog slider: could not load more articles", e);
        return false;
      })
      .finally(() => {
        loading.current = null;
        setBusy(false);
      });
    return loading.current;
  }, [cursor, blogHandle, perLoad]);

  useEffect(() => {
    updateArrows();
  }, [cards, cursor, updateArrows]);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (cursor && nearEnd()) loadMore();
        updateArrows();
      });
    };
    t.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      t.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, loadMore, updateArrows]);

  useEffect(() => {
    if (!cursor || !root.current || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          io.disconnect();
          if (nearEnd()) loadMore();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(root.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = () => {
    const t = track.current!;
    if (!atEnd()) return t.scrollBy({ left: step(), behavior: "smooth" });
    if (!cursor) return;
    const from = t.scrollLeft;
    loadMore().then((added) => added && t.scrollTo({ left: from + step(), behavior: "smooth" }));
  };
  const prev = () => {
    if (!atStart()) track.current!.scrollBy({ left: -step(), behavior: "smooth" });
  };

  return (
    <div ref={root} className="relative w-full group/slider" data-blog-slider data-section-id={sectionId} aria-busy={busy || undefined}>
      <button type="button" onClick={prev} disabled={arrows.prev} aria-label="Previous" className="blog-slider-arrow absolute -left-2 sm:-left-4 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button type="button" onClick={next} disabled={arrows.next} aria-label="Next" className="blog-slider-arrow absolute -right-2 sm:-right-4 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3 rounded-full bg-white/90 backdrop-blur-md shadow-xl border border-zinc-200 transition-opacity cursor-pointer flex sm:opacity-0 sm:group-hover/slider:opacity-100">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-900" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
      </button>
      <div ref={track} data-blog-track className="blog-slider-track flex gap-6 overflow-x-auto snap-x snap-mandatory pt-3 pb-8">
        {cards.map((a) => (
          <BlogCard key={a.url} a={a} />
        ))}
        {cursor && (
          <div data-blog-sentinel className="blog-slider-loader shrink-0 flex items-center justify-center" aria-hidden="true">
            <span className="blog-slider-spinner"></span>
          </div>
        )}
      </div>
    </div>
  );
}

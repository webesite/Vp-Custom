"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** about-us.liquid `j1InitCountUp`: counts a stat up from 0 once it scrolls into view. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const animate = () => {
      const match = value.match(/^([\d,.]+)(.*)$/);
      if (!match || reduceMotion) {
        el.textContent = value;
        return;
      }
      const numPart = match[1];
      const suffix = match[2];
      const hasComma = numPart.includes(",");
      const decimals = numPart.match(/\.(\d+)/)?.[1].length ?? 0;
      const endValue = parseFloat(numPart.replace(/,/g, ""));
      if (isNaN(endValue)) {
        el.textContent = value;
        return;
      }
      const format = (v: number) => {
        const fixed = v.toFixed(decimals);
        if (!hasComma) return fixed + suffix;
        const p = fixed.split(".");
        p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return p.join(".") + suffix;
      };
      let start: number | null = null;
      const step = (ts: number) => {
        if (start === null) start = ts;
        const progress = Math.min((ts - start) / 1500, 1);
        el.textContent = format(endValue * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) raf = requestAnimationFrame(step);
        else el.textContent = value;
      };
      raf = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          observer.unobserve(e.target);
          animate();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return (
    <h3 ref={ref} className={className} data-count={value} suppressHydrationWarning>
      0
    </h3>
  );
}

/**
 * `{% form 'contact' %}`: posts every `contact[...]` field to /api/contact (stored for /admin/messages).
 * After a successful post `successView` replaces the fields (wholesale) or `successBanner` is shown
 * above them (contact page), like `form.posted_successfully?`.
 */
export function ContactForm({
  className,
  children,
  successBanner,
  successView,
  errorClassName,
}: {
  className?: string;
  children: ReactNode;
  successBanner?: ReactNode;
  successView?: ReactNode;
  errorClassName: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  const posted = state === "ok";
  return (
    <form
      method="post"
      action="/api/contact"
      id="contact_form"
      acceptCharset="UTF-8"
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "sending") return;
        const form = e.currentTarget;
        const fields: Record<string, string> = {};
        for (const [k, v] of new FormData(form)) {
          const m = /^contact\[(.+)\]$/.exec(k);
          if (m && typeof v === "string") fields[m[1]] = v;
        }
        setState("sending");
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields, page: window.location.pathname }),
        }).catch(() => null);
        const j = (await res?.json().catch(() => ({}))) as { error?: string } | undefined;
        if (res?.ok) {
          form.reset();
          setState("ok");
        } else {
          setError(j?.error || "Something went wrong. Please try again.");
          setState("error");
        }
      }}
    >
      <input type="hidden" name="form_type" value="contact" />
      <input type="hidden" name="utf8" value="✓" />
      {posted && successView ? (
        successView
      ) : (
        <>
          {posted && successBanner}
          {state === "error" && (
            <div className={errorClassName}>
              <ul>
                <li>{error}</li>
              </ul>
            </div>
          )}
          {children}
        </>
      )}
    </form>
  );
}

/** wholesale-hero.liquid counter: counts `[data-ws-counter]` up from 0 when it scrolls into view. */
export function WsCounter({ target, prefix, suffix, className }: { target: string; prefix: string; suffix: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || el.dataset.animated === "1") continue;
          el.dataset.animated = "1";
          const end = parseInt(target, 10) || 0;
          let start: number | null = null;
          const step = (ts: number) => {
            if (start === null) start = ts;
            const progress = Math.min((ts - start) / 1600, 1);
            const current = Math.floor((1 - Math.pow(1 - progress, 3)) * end);
            el.textContent = prefix + (progress < 1 ? current : end) + suffix;
            if (progress < 1) raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, prefix, suffix]);
  return (
    <div ref={ref} className={className} data-ws-counter={target} data-ws-prefix={prefix} data-ws-suffix={suffix} suppressHydrationWarning>
      {`${prefix}0${suffix}`}
    </div>
  );
}

/** wholesale-catalog.liquid: prev/next arrows scroll the snap track by one card. */
export function WsCatalogArrows() {
  const scroll = (e: React.MouseEvent<HTMLButtonElement>, dir: 1 | -1) => {
    const track = e.currentTarget.closest("[data-ws-catalog]")?.querySelector<HTMLElement>("[data-ws-track]");
    if (!track) return;
    const card = track.querySelector("div");
    const w = card ? card.getBoundingClientRect().width : 300;
    track.scrollBy({ left: dir * (w + 28), behavior: "smooth" });
  };
  const cls = "w-12 h-12 rounded-full border flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 bg-white border-zinc-200 text-zinc-800 hover:bg-zinc-50 hover:shadow-md";
  return (
    <div className="flex items-center gap-3.5 self-start md:self-auto pt-2">
      <button type="button" data-ws-prev className={cls} aria-label="Scroll left" onClick={(e) => scroll(e, -1)}>
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button type="button" data-ws-next className={cls} aria-label="Scroll right" onClick={(e) => scroll(e, 1)}>
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </button>
    </div>
  );
}

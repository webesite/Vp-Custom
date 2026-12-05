"use client";
import { useEffect, useRef, useState } from "react";

/** sections/article.liquid {% javascript %}: top progress bar that fills while the body is read. */
export function ReadingProgress() {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const body = document.querySelector<HTMLElement>("[data-jarticle-body]");
    if (!bar.current || !body) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = body.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.4;
      const scrolled = window.innerHeight * 0.6 - rect.top;
      const ratio = total > 0 ? scrolled / total : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(Math.max(ratio, 0), 1)})`;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    update();
    document.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div className="jarticle-progress" aria-hidden="true">
      <span ref={bar} className="jarticle-progress__bar" data-jarticle-progress></span>
    </div>
  );
}

/** snippets/jarticle-share.liquid copy-link button (+ its {% javascript %}). */
export function CopyLinkButton({ url, label, copiedLabel, className }: { url: string; label: string; copiedLabel: string; className: string }) {
  const [copied, setCopied] = useState(false);
  const done = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const copy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done);
      return;
    }
    const field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    try {
      document.execCommand("copy");
      done();
    } finally {
      document.body.removeChild(field);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      data-jarticle-copy={url}
      data-copied-label={copiedLabel}
      title={copied ? copiedLabel : undefined}
      aria-label={label}
      className={`${className} jarticle-copy cursor-pointer relative${copied ? " is-copied" : ""}`}
    >
      <svg className="jarticle-copy__idle w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
      <svg className="jarticle-copy__done w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
    </button>
  );
}

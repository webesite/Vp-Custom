"use client";

import { useEffect, useRef, useState } from "react";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const onClick = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`footer-copy p-1.5 rounded-lg transition-all cursor-pointer shrink-0 hover:text-zinc-700 hover:bg-zinc-100 ${copied ? "text-success" : "text-zinc-400"}`}
      data-copy-value={value}
      title="Copy Number"
      aria-label="Copy number"
    >
      <svg className={`footer-copy__copy w-3.5 h-3.5${copied ? " hidden" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      <svg className={`footer-copy__check w-3.5 h-3.5${copied ? "" : " hidden"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </button>
  );
}

/** Visible only while the footer is in view (IntersectionObserver, as in the theme). */
export function ScrollTopButton({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const footer = ref.current?.closest("footer");
    if (!footer || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => setVisible(e.isIntersecting)), { threshold: 0 });
    io.observe(footer);
    return () => io.disconnect();
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`footer-scroll-top fixed bottom-6 left-6 md:bottom-8 md:left-8 z-40 p-3 rounded-full border transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center bg-white border-zinc-200 text-zinc-700 hover:text-success hover:bg-zinc-50 hover:border-success/20 shadow-lg${visible ? " is-visible" : ""}`}
      title={label}
      aria-label={label}
    >
      <svg className="w-4 h-4 stroke-[2.5px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="19" x2="12" y2="5" />
        <polyline points="5 12 12 5 19 12" />
      </svg>
    </button>
  );
}

/** `{% form 'customer' %}` newsletter signup → /api/newsletter (Admin API customerCreate, tag "newsletter"). */
export function NewsletterForm({ sectionId, placeholder }: { sectionId: string; placeholder: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: fd.get("contact[email]") }) });
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.ok) {
          setState("ok");
          e.currentTarget?.reset();
        } else {
          setState("error");
          setError(j.error || "Something went wrong");
        }
      }}
    >
      {state === "ok" && <p className="text-[11px] text-success font-semibold pt-1">Thanks for subscribing.</p>}
      {state === "error" && (
        <div className="errors">
          <ul>
            <li>{error}</li>
          </ul>
        </div>
      )}
      <div className="relative flex items-center pt-1">
        <input
          id={`newsletter-email-${sectionId}`}
          name="contact[email]"
          aria-label={placeholder}
          type="email"
          required
          placeholder={placeholder}
          className="w-full text-[11px] py-1.5 pl-3 pr-8 rounded-lg border transition-all focus:outline-none bg-white border-zinc-200 text-zinc-900 focus:border-brand"
        />
        <button type="submit" className="absolute right-1.5 p-1 rounded transition-all cursor-pointer text-brand hover:text-brand-dark" aria-label="Submit email">
          <svg className="w-3.5 h-3.5 stroke-[3px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </form>
  );
}

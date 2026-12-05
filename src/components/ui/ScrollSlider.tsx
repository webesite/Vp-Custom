"use client";

import { useRef } from "react";

/**
 * Track that scrolls by `step` px and wraps at the ends (best-sellers / flash-deals JS).
 * Buttons are passed as elements carrying `data-slider-prev` / `data-slider-next`.
 */
export function ScrollSlider({
  rootClassName,
  rootProps,
  trackClassName,
  trackStyle,
  prevButton,
  nextButton,
  step = 324,
  children,
}: {
  rootClassName: string;
  rootProps?: Record<string, string>;
  trackClassName: string;
  trackStyle?: React.CSSProperties;
  prevButton: React.ReactNode;
  nextButton: React.ReactNode;
  step?: number;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const onClick = (e: React.MouseEvent) => {
    const t = track.current;
    const el = e.target as HTMLElement;
    if (!t) return;
    if (el.closest("[data-slider-next]")) {
      if (t.scrollLeft + t.clientWidth >= t.scrollWidth - 10) t.scrollTo({ left: 0, behavior: "smooth" });
      else t.scrollBy({ left: step, behavior: "smooth" });
    } else if (el.closest("[data-slider-prev]")) {
      if (t.scrollLeft <= 0) t.scrollTo({ left: t.scrollWidth, behavior: "smooth" });
      else t.scrollBy({ left: -step, behavior: "smooth" });
    }
  };
  return (
    <div className={rootClassName} {...rootProps} onClick={onClick}>
      {prevButton}
      {nextButton}
      <div ref={track} className={trackClassName} style={trackStyle}>
        {children}
      </div>
    </div>
  );
}

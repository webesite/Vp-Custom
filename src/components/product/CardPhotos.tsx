"use client";

import Link from "next/link";
import { useState } from "react";
import { ShopImage } from "@/components/ui/ShopImage";

/** Card photo with small ‹ › arrows to flip through the product's photos (only when it has more than one). */
export function CardPhotos({ href, images, title, eager, sizes }: { href: string; images: string[]; title: string; eager?: boolean; sizes?: string }) {
  const [i, setI] = useState(0);
  const n = images.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  return (
    <>
      <Link href={href} className="vp-bsx-card__img" tabIndex={-1} aria-hidden="true">
        <span className="vp-bsx-card__halo" />
        <ShopImage key={images[i]} src={images[i]} width={600} alt="" loading={eager && i === 0 ? "eager" : "lazy"} sizes={sizes} />
      </Link>
      <button type="button" className="vp-card-arrow vp-card-arrow--prev" aria-label={`Previous photo of ${title}`} onClick={() => go(-1)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button type="button" className="vp-card-arrow vp-card-arrow--next" aria-label={`Next photo of ${title}`} onClick={() => go(1)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </button>
      <span className="vp-card-dots" aria-hidden="true">
        {images.map((u, k) => <i key={u} className={k === i ? "is-on" : undefined} />)}
      </span>
    </>
  );
}

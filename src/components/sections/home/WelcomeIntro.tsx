import Link from "next/link";
import type { SectionProps } from "../index";
import { imageUrl, linkUrl, str } from "@/lib/theme/settings";

/** "Welcome to Vape Pods": short shop introduction with a photo, under the hero slider. All text is set in Admin → Theme. */
export default function WelcomeIntro({ section }: SectionProps) {
  const s = section.settings;
  const heading = str(s, "heading");
  const text = str(s, "text");
  if (!heading && !text) return null;
  const badge = str(s, "badge");
  const image = str(s, "image");
  const alt = str(s, "image_alt") || heading;
  const button = str(s, "button_label");
  const url = linkUrl(str(s, "button_link"), "");
  const points = str(s, "points").split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 4);
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const flip = str(s, "image_side", "right") === "left";

  return (
    <section className="vp-wi">
      <div className={`vp-wi__card${image ? "" : " is-text"}${flip ? " is-flip" : ""}`}>
        <div className="vp-wi__body">
          {heading && <h2 className="vp-wi__title">{heading}</h2>}
          {badge && <p className="vp-wi__badge">{badge}</p>}
          <div className="vp-wi__text">
            {paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {points.length > 0 && (
            <ul className="vp-wi__points">
              {points.map((p) => (
                <li key={p}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                  {p}
                </li>
              ))}
            </ul>
          )}
          {button && url && (
            <Link href={url} className="vp-wi__btn">
              {button}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          )}
        </div>
        {image && (
          <div className="vp-wi__media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl(image, 1200)}
              srcSet={[600, 900, 1200].map((w) => `${imageUrl(image, w)} ${w}w`).join(", ")}
              sizes="(min-width: 900px) 45vw, 100vw"
              width={1200}
              height={900}
              alt={alt}
              loading="lazy"
              decoding="async"
            />
          </div>
        )}
      </div>
    </section>
  );
}

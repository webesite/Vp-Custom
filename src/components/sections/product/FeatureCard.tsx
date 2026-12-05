import { ShopImage } from "@/components/ui/ShopImage";
import { assetUrl } from "@/lib/theme/settings";
import { stripHtml } from "@/lib/liquid";

export type FeatureCardProps = {
  eyebrow?: string;
  headingTop: string;
  headingAccent: string;
  headingTag?: string;
  gradient?: string;
  body: string;
  flip?: boolean;
  /** CDN url / shopify:// ref plus optional intrinsic size. */
  image?: { url: string; alt?: string; width?: number; height?: number } | null;
  fallbackAsset?: string;
  extrasStyle?: string;
  extras?: string;
};

const CHECK = <path d="m9 11 3 3L22 4" />;

/** snippets/juul1-feature-card.liquid */
export function FeatureCard(p: FeatureCardProps) {
  const tag = (p.headingTag ?? "").trim().toLowerCase();
  const Heading = (tag === "h1" || tag === "h2" ? tag : "h3") as "h1" | "h2" | "h3";
  const g = (p.gradient ?? "").trim().toLowerCase();
  const accent = g.includes("#") ? (p.gradient ?? "") : g === "orange" ? "#EF4444" : "#10B981";
  const extras = p.extras ?? "";
  const list = extras
    .replace(/\r?\n/g, "<br />\n")
    .replaceAll("</p>", "<br />")
    .replaceAll("</li>", "<br />")
    .replaceAll("<br>", "<br />")
    .replaceAll("<br/>", "<br />")
    .split("<br />")
    .map((e) => stripHtml(e).trim())
    .filter(Boolean);
  let style = (p.extrasStyle ?? "").trim().toLowerCase();
  if (!style && extras) style = "checklist";
  const hasMedia = Boolean(p.image?.url) || Boolean(p.fallbackAsset);
  const imgClass = "absolute inset-0 w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-700 ease-out";

  return (
    <div className="rounded-[2rem] border border-zinc-200 bg-white shadow-sm px-5 py-8 sm:p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
      <div className={`${hasMedia ? "lg:col-span-7" : "lg:col-span-12"} space-y-6 text-center lg:text-left${hasMedia ? ` order-2 ${p.flip ? "lg:order-2" : "lg:order-1"}` : ""}`}>
        {p.eyebrow ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border" style={{ backgroundColor: `color-mix(in srgb, ${accent} 10%, transparent)`, borderColor: `color-mix(in srgb, ${accent} 20%, transparent)`, color: accent }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .962 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.962 0z" /></svg>
            <span className="text-[10px] font-black uppercase tracking-[0.15em]">{p.eyebrow}</span>
          </div>
        ) : null}
        <Heading className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.05] text-zinc-950">
          {p.headingTop} <br />
          <span style={{ color: accent }}>{p.headingAccent}</span>
        </Heading>
        <div className="text-base font-medium leading-relaxed text-zinc-600 space-y-4" dangerouslySetInnerHTML={{ __html: p.body }} />
        {style === "tiles" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {list.map((t, i) => {
              const [c, title, text] = t.split("|");
              const [tile, tileTitle] = c === "green" || c === "yellow" ? ["bg-brand/10 border-brand/20", "text-brand"] : c === "red" ? ["bg-success/10 border-success/25", "text-success"] : ["bg-zinc-50 border-zinc-200", "text-zinc-950"];
              return (
                <div key={i} className={`p-3 rounded-xl border ${tile}`}>
                  <h5 className={`text-sm font-black mb-1 ${tileTitle}`} dangerouslySetInnerHTML={{ __html: title ?? "" }} />
                  <p className="text-xs font-medium text-zinc-500" dangerouslySetInnerHTML={{ __html: text ?? "" }} />
                </div>
              );
            })}
          </div>
        ) : style === "steps" ? (
          <div className="space-y-3 pt-2">
            {list.map((t, i) => (
              <div key={i} className="flex items-center justify-start gap-3 text-sm font-bold text-left">
                <div className="w-6 h-6 shrink-0 rounded-full bg-brand/20 flex items-center justify-center">
                  <span className="text-[10px] text-brand">{i + 1}</span>
                </div>
                <span className="text-zinc-800" dangerouslySetInnerHTML={{ __html: t }} />
              </div>
            ))}
          </div>
        ) : style === "checklist" ? (
          <div className="space-y-3 pt-2">
            {list.map((t, i) => {
              const [c, label] = t.split("|");
              const [bg, ic] = c === "green" ? ["bg-brand/20", "text-brand"] : c === "zinc" ? ["bg-zinc-500/20", "text-zinc-500"] : ["bg-success/20", "text-success"];
              return (
                <div key={i} className="flex items-center justify-start gap-3 text-sm font-bold text-left">
                  <div className={`w-6 h-6 shrink-0 rounded-full ${bg} flex items-center justify-center`}>
                    <svg className={`w-3.5 h-3.5 shrink-0 ${ic}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{CHECK}<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
                  </div>
                  <span className="text-zinc-600" dangerouslySetInnerHTML={{ __html: label ?? "" }} />
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      {hasMedia && (
        <div className={`lg:col-span-5 h-[350px] sm:h-[450px] lg:h-[550px] w-full relative order-1 ${p.flip ? "lg:order-1" : "lg:order-2"}`}>
          <div className="w-full h-full relative rounded-[2rem] overflow-hidden group bg-zinc-950 border border-zinc-800 shadow-xl">
            {p.image?.url ? (
              <ShopImage
                src={p.image.url}
                width={1200}
                imgWidth={p.image.width ? Math.min(1200, p.image.width) : undefined}
                imgHeight={p.image.width && p.image.height ? Math.round((Math.min(1200, p.image.width) * p.image.height) / p.image.width) : undefined}
                alt={p.image.alt ?? ""}
                className={imgClass}
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(p.fallbackAsset!)} alt={`${p.headingTop} ${p.headingAccent}`} className={imgClass} loading="lazy" width={1000} height={1000} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { imageUrl } from "@/lib/theme/settings";
import { PlaceholderSvg } from "@/components/ui/PlaceholderSvg";

export type BlogCardData = { url: string; title: string; image: { url: string; alt: string; width?: number; height?: number } | null; date: string; readLabel: string; excerpt: string; category: string };

const IMG = "w-full h-full object-cover transition-transform duration-700 group-hover:scale-110";

/** snippets/blog-article-card.liquid (also the static post_N fallback cards) */
export function BlogCard({ a }: { a: BlogCardData }) {
  return (
    <Link href={a.url} className="blog-slider-card snap-start shrink-0 group flex flex-col rounded-3xl overflow-hidden border transition-all duration-500 hover:-translate-y-2 hover:shadow-xl bg-zinc-50 border-zinc-200 hover:shadow-zinc-200/50 no-underline">
      <div className="w-full overflow-hidden relative">
        <div className="absolute inset-0 bg-black/10 z-10 group-hover:bg-transparent transition-colors duration-500"></div>
        <div className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest backdrop-blur-md bg-white/90 text-zinc-900">{a.category}</div>
        {a.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl(a.image.url, 800)}
            srcSet={`${imageUrl(a.image.url, 352)} 352w, ${imageUrl(a.image.url, 800)} 800w`}
            alt={a.title}
            width={800}
            height={a.image.width && a.image.height ? Math.round((800 * a.image.height) / a.image.width) : undefined}
            loading="lazy"
            className={IMG}
          />
        ) : (
          <PlaceholderSvg className="w-full h-full object-cover" />
        )}
      </div>
      <div className="p-6 sm:p-8 flex flex-col flex-1">
        <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest mb-4 text-zinc-500">
          <span>{a.date}</span>
          <span className="w-1 h-1 rounded-full bg-zinc-300"></span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            {a.readLabel}
          </span>
        </div>
        <h3 className="text-lg sm:text-xl font-black leading-tight mb-3 transition-colors text-zinc-900 group-hover:text-success">{a.title}</h3>
        <p className="text-sm font-light leading-relaxed mb-6 flex-1 line-clamp-3 text-zinc-600">{a.excerpt}</p>
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase mt-auto transition-colors text-zinc-950 group-hover:text-success">
          Read Article
          <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
        </div>
      </div>
    </Link>
  );
}

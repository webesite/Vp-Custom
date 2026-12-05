import type { SectionProps } from "../index";
import { getSitemapData } from "@/lib/data/content";

const Chevron = ({ className = "w-3.5 h-3.5 text-zinc-300 group-hover:text-brand group-hover:translate-x-1 transition-all shrink-0" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);
const SmallChevron = ({ hover = true }: { hover?: boolean }) => (
  <svg className={`w-3.5 h-3.5 text-zinc-400 ${hover ? "group-hover:text-brand " : ""}shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>
);

/** Hard-coded links of snippets/html-sitemap.liquid ("Main Pages"). */
const MAIN_PAGES: [string, string][] = [
  ["/", "Home Page"],
  ["/collections/all", "All Products Catalog"],
  ["/collections/buy-juul-1-pods-in-uae", "JUUL 1 Series"],
  ["/collections/buy-juul-2-pods-in-uae", "JUUL 2 Series"],
  ["/pages/about-us", "About Us"],
  ["/pages/contact-us", "Contact Us"],
  ["/pages/wholesale", "Wholesale Enquiry"],
  ["/pages/wishlist", "Wishlist"],
  ["/search", "Search Store"],
  ["/cart", "Shopping Cart"],
];

/** Shown when the shop has no Shopify policies (always the case here). */
const POLICIES: [string, string][] = [
  ["/policies/privacy-policy", "Privacy Policy"],
  ["/policies/terms-of-service", "Terms of Service"],
  ["/policies/shipping-policy", "Shipping Policy"],
  ["/policies/refund-policy", "Refund & Return Policy"],
];

/** snippets/html-sitemap.liquid */
export async function HtmlSitemap({ pageHtml }: { pageHtml?: string }) {
  const { collections, articles } = await getSitemapData();
  const news = articles.filter((a) => a.blog === "news").slice(0, 6);
  return (
    <div className="html-sitemap-section relative overflow-hidden bg-zinc-50 py-6">
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-[120px] pointer-events-none opacity-[0.05]"
        style={{ background: "radial-gradient(circle, var(--color-brand) 0%, transparent 70%)" }}
        aria-hidden="true"
      ></div>
      <div className="relative z-10 max-w-7xl mx-auto">
        {pageHtml?.trim() && <div className="mb-8 p-6 bg-white border border-zinc-200 rounded-3xl shadow-sm text-sm text-zinc-600" dangerouslySetInnerHTML={{ __html: pageHtml }} />}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-zinc-100">
                <div className="w-10 h-10 rounded-2xl bg-brand/10 flex items-center justify-center text-brand shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-black text-zinc-950 font-outfit">Main Pages</h2>
                  <p className="text-xs text-zinc-400">Core store navigation</p>
                </div>
              </div>
              <ul className="space-y-3 text-sm">
                {MAIN_PAGES.map(([href, label]) => (
                  <li key={href}>
                    <a href={href} className="flex items-center justify-between text-zinc-700 hover:text-brand font-semibold transition-colors py-1 group">
                      <span>{label}</span>
                      <Chevron />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-zinc-100">
                <div className="w-10 h-10 rounded-2xl bg-brand/10 flex items-center justify-center text-brand shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 12v9.5" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-black text-zinc-950 font-outfit">Product Collections</h2>
                  <p className="text-xs text-zinc-400">All category listings</p>
                </div>
              </div>
              <ul className="space-y-3 text-sm max-h-[420px] overflow-y-auto pr-2 custom-scrollbar">
                {collections.map((c) => (
                  <li key={c.handle}>
                    <a href={`/collections/${c.handle}`} className="flex items-center justify-between text-zinc-700 hover:text-brand font-semibold transition-colors py-1 group">
                      <span className="truncate pr-2">{c.title}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-500 font-normal shrink-0 group-hover:bg-brand/10 group-hover:text-brand">{c.n} items</span>
                    </a>
                  </li>
                ))}
                {!collections.length && <li className="text-xs text-zinc-400">No collections found.</li>}
              </ul>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-8">
              <div>
                <div className="flex items-center gap-3 mb-4 pb-3 border-b border-zinc-100">
                  <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center text-brand shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" /><path d="M6 6h10" /><path d="M6 10h10" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-950 font-outfit">Guides &amp; Blog</h3>
                    <p className="text-[11px] text-zinc-400">Articles &amp; vape updates</p>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm">
                  {news.length ? (
                    news.map((a) => (
                      <li key={a.handle}>
                        <a href={`/blogs/${a.blog}/${a.handle}`} className="flex items-center justify-between text-zinc-700 hover:text-brand font-medium transition-colors py-0.5 group">
                          <span className="truncate pr-2">{a.title}</span>
                          <SmallChevron />
                        </a>
                      </li>
                    ))
                  ) : (
                    <li>
                      <a href="/blogs/news" className="flex items-center justify-between text-zinc-700 hover:text-brand font-medium transition-colors py-0.5">
                        <span>Latest Vape News &amp; Guides</span>
                        <SmallChevron hover={false} />
                      </a>
                    </li>
                  )}
                </ul>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-4 pb-3 border-b border-zinc-100">
                  <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center text-brand shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-950 font-outfit">Policies &amp; Compliance</h3>
                    <p className="text-[11px] text-zinc-400">Legal &amp; customer service</p>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm">
                  {POLICIES.map(([href, label]) => (
                    <li key={href}>
                      <a href={href} className="flex items-center justify-between text-zinc-700 hover:text-brand font-medium transition-colors py-0.5">
                        <span>{label}</span>
                        <SmallChevron hover={false} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** sections/html-sitemap.liquid */
export default async function HtmlSitemapSection({ ctx }: SectionProps) {
  return (
    <div className="html-sitemap-section relative overflow-hidden bg-zinc-50 pt-12 pb-16 sm:pb-24">
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
        <HtmlSitemap pageHtml={ctx?.storePage?.bodyHtml} />
      </div>
    </div>
  );
}

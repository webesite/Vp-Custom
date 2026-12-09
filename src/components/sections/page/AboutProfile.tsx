import type { SectionProps } from "../index";
import { imageUrl, linkUrl, num, str } from "@/lib/theme/settings";
import { DEFAULT_ABOUT_AUTHOR, findAuthor, getBusinessFacts, getShopCounts } from "@/lib/data/about";
import { formatArticleDate, getAuthorArticles } from "@/lib/data/blog";
import { textLines, pipeParts } from "./AboutUs";

const Icon = ({ d, className = "vp-ap__ico" }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const I = {
  check: "M20 6 9 17l-5-5",
  pin: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm18 2-10 7L2 6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2",
  chat: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  doc: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8M8 17h5",
};

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "VP";

/** templates/page.about-us.json → "about-profile": the team (or a named expert) behind the shop, built for E-E-A-T. */
export default async function AboutProfile({ section }: SectionProps) {
  const s = section.settings;
  const authorName = str(s, "author") || DEFAULT_ABOUT_AUTHOR;
  const guidesLimit = Math.min(6, Math.max(0, num(s, "guides_count", 3)));
  const [author, facts, counts, guides] = await Promise.all([
    findAuthor(authorName),
    getBusinessFacts(),
    getShopCounts().catch(() => ({ kits: 0, brands: 0 })),
    getAuthorArticles(authorName, guidesLimit || 1).catch(() => ({ total: 0, articles: [] })),
  ]);

  const name = author?.name || authorName;
  const role = author?.role || str(s, "role");
  const bio = author?.bio || str(s, "bio");
  const photo = author?.photo || (str(s, "photo") ? imageUrl(str(s, "photo"), 400) : "");
  const expertise = author?.expertise?.length ? author.expertise : textLines(str(s, "expertise"));
  const profileLinks = author?.links?.length ? author.links : facts.socials;
  const badges = textLines(str(s, "badges"));
  const experience = textLines(str(s, "experience")).map(pipeParts);
  const standards = textLines(str(s, "standards"));
  const policies = textLines(str(s, "policies")).map(pipeParts).filter((p) => p[0] && p[1]);
  const license = str(s, "trade_license");
  const reviewed = str(s, "reviewed_on");
  const shopUrl = linkUrl(str(s, "cta_link"), "/collections/all") || "/collections/all";

  const stats = [
    counts.kits ? { v: String(counts.kits), l: str(s, "stat_kits_label", "pod kits in stock") } : null,
    counts.brands ? { v: String(counts.brands), l: str(s, "stat_brands_label", "brands we stock") } : null,
    guides.total ? { v: String(guides.total), l: str(s, "stat_guides_label", "guides published") } : null,
    facts.hours ? { v: facts.hours.split(",")[0].trim(), l: facts.hours.includes(",") ? facts.hours.split(",").slice(1).join(",").trim() : str(s, "stat_hours_label", "open for orders & questions") } : null,
  ].filter(Boolean) as { v: string; l: string }[];

  return (
    <section className="vp-ap" id="team">
      <div className="vp-ap__wrap">
        {/* ---------- profile card ---------- */}
        <header className="vp-ap__card vp-ap__hero">
          <div className="vp-ap__id">
            <div className="vp-ap__avatar">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt={name} width={160} height={160} />
              ) : (
                <span aria-hidden="true">{initials(name)}</span>
              )}
              <span className="vp-ap__verified" title={str(s, "verified_label", "Verified UAE business")}>
                <Icon d={I.check} className="vp-ap__ico vp-ap__ico--sm" />
              </span>
            </div>
            <div className="vp-ap__who">
              {str(s, "eyebrow") && <span className="vp-ap__pill">{str(s, "eyebrow")}</span>}
              <h1 className="vp-ap__name">{str(s, "heading") || name}</h1>
              <p className="vp-ap__role">
                {str(s, "heading") ? <strong>{name}</strong> : null}
                {str(s, "heading") && role ? " · " : null}
                {role}
              </p>
              {facts.address && (
                <p className="vp-ap__loc">
                  <Icon d={I.pin} /> {facts.address}
                </p>
              )}
            </div>
          </div>

          {bio && <div className="vp-ap__bio">{bio.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}

          {badges.length > 0 && (
            <ul className="vp-ap__badges">
              {badges.map((b) => (
                <li key={b}>
                  <Icon d={I.shield} /> {b}
                </li>
              ))}
            </ul>
          )}

          <div className="vp-ap__actions">
            <a className="vp-ap__btn vp-ap__btn--solid" href={shopUrl}>
              {str(s, "cta_label", "Shop pod kits")} <Icon d={I.arrow} />
            </a>
            {facts.whatsapp && (
              <a className="vp-ap__btn" href={facts.whatsapp} target="_blank" rel="noopener">
                <Icon d={I.chat} /> {str(s, "whatsapp_label", "Ask us on WhatsApp")}
              </a>
            )}
          </div>

          {stats.length > 0 && (
            <dl className="vp-ap__stats">
              {stats.map((x) => (
                <div key={x.l}>
                  <dt>{x.v}</dt>
                  <dd>{x.l}</dd>
                </div>
              ))}
            </dl>
          )}
        </header>

        <div className="vp-ap__grid">
          {/* ---------- experience ---------- */}
          {experience.length > 0 && (
            <section className="vp-ap__card">
              <h2 className="vp-ap__h2">{str(s, "experience_heading", "What we do every day")}</h2>
              <ol className="vp-ap__steps">
                {experience.map(([title, text], i) => (
                  <li key={i}>
                    <span className="vp-ap__num">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{title}</h3>
                      {text && <p>{text}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="vp-ap__stack">
            {/* ---------- expertise ---------- */}
            {expertise.length > 0 && (
              <section className="vp-ap__card">
                <h2 className="vp-ap__h2">{str(s, "expertise_heading", "Areas of expertise")}</h2>
                <ul className="vp-ap__tags">
                  {expertise.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* ---------- editorial standards ---------- */}
            {standards.length > 0 && (
              <section className="vp-ap__card">
                <h2 className="vp-ap__h2">{str(s, "standards_heading", "How we write our guides")}</h2>
                <ul className="vp-ap__checks">
                  {standards.map((t) => (
                    <li key={t}>
                      <Icon d={I.check} /> <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {/* ---------- latest guides ---------- */}
        {guidesLimit > 0 && guides.articles.length > 0 && (
          <section className="vp-ap__card">
            <div className="vp-ap__row">
              <h2 className="vp-ap__h2">{str(s, "guides_heading", "Latest guides from the team")}</h2>
              {str(s, "guides_url") && (
                <a className="vp-ap__more" href={linkUrl(str(s, "guides_url"))}>
                  {str(s, "guides_link_label", "All guides")} <Icon d={I.arrow} />
                </a>
              )}
            </div>
            <ul className="vp-ap__guides">
              {guides.articles.slice(0, guidesLimit).map((a) => (
                <li key={a.url}>
                  <a href={a.url}>
                    {a.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imageUrl(a.image.url, 600)} alt={a.image.alt || a.title} loading="lazy" width={600} height={400} />
                    ) : (
                      <span className="vp-ap__noimg"><Icon d={I.doc} /></span>
                    )}
                    <span className="vp-ap__gmeta">
                      {a.category} · {formatArticleDate(a.publishedAt)}
                    </span>
                    <span className="vp-ap__gtitle">{a.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ---------- business details ---------- */}
        <section className="vp-ap__card vp-ap__biz">
          <div>
            <h2 className="vp-ap__h2">{str(s, "details_heading", "Business details")}</h2>
            {str(s, "details_text") && <p className="vp-ap__muted">{str(s, "details_text")}</p>}
            <dl className="vp-ap__facts">
              <div><dt>{str(s, "label_business", "Business")}</dt><dd>{facts.name}</dd></div>
              {license && <div><dt>{str(s, "label_license", "Trade licence")}</dt><dd>{license}</dd></div>}
              {facts.address && (
                <div>
                  <dt>{str(s, "label_address", "Address")}</dt>
                  <dd>{facts.mapUrl ? <a href={facts.mapUrl} target="_blank" rel="noopener">{facts.address}</a> : facts.address}</dd>
                </div>
              )}
              {facts.phone && <div><dt>{str(s, "label_phone", "Phone")}</dt><dd><a href={`tel:${facts.phone.replace(/\s/g, "")}`}>{facts.phone}</a></dd></div>}
              {facts.email && <div><dt>{str(s, "label_email", "Email")}</dt><dd><a href={`mailto:${facts.email}`}>{facts.email}</a></dd></div>}
              {facts.hours && <div><dt>{str(s, "label_hours", "Hours")}</dt><dd>{facts.hours}</dd></div>}
            </dl>
          </div>
          <div className="vp-ap__side">
            {profileLinks.length > 0 && (
              <>
                <h3 className="vp-ap__h3">{str(s, "follow_heading", "Find us online")}</h3>
                <ul className="vp-ap__links">
                  {profileLinks.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="noopener me">{l.label}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {policies.length > 0 && (
              <>
                <h3 className="vp-ap__h3">{str(s, "policies_heading", "Policies")}</h3>
                <ul className="vp-ap__links">
                  {policies.map(([label, url]) => (
                    <li key={url}>
                      <a href={linkUrl(url, url)}>{label}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        {(reviewed || str(s, "age_note")) && (
          <p className="vp-ap__foot">
            {str(s, "age_note")}
            {str(s, "age_note") && reviewed ? " · " : ""}
            {reviewed && (
              <>
                {str(s, "reviewed_label", "Page last reviewed")}: <time>{reviewed}</time>
              </>
            )}
          </p>
        )}
      </div>
    </section>
  );
}

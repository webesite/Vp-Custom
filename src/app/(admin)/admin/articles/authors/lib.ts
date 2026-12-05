import { sql } from "@/lib/db";

export interface AuthorLink {
  label: string;
  url: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  slug: string;
  role: string;
  bio: string;
  photo: string;
  expertise: string[];
  links: AuthorLink[];
}

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

const httpsUrl = (v: unknown) => {
  const s = String(v ?? "").trim();
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s.slice(0, 400) : "";
};

const localOrHttps = (v: unknown) => {
  const s = String(v ?? "").trim();
  return /^(\/|https:\/\/)[^\s"'<>]*$/.test(s) ? s.slice(0, 400) : "";
};

export const authorSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

type RawAuthor = {
  id?: unknown;
  name?: unknown;
  slug?: unknown;
  role?: unknown;
  bio?: unknown;
  photo?: unknown;
  expertise?: unknown;
  links?: unknown;
};

type RawLink = {
  label?: unknown;
  url?: unknown;
};

export function cleanAuthors(input: unknown): BlogAuthor[] {
  const list = Array.isArray(input) ? (input as RawAuthor[]) : [];
  const seen = new Set<string>();
  const out: BlogAuthor[] = [];
  for (const a of list.slice(0, 50)) {
    const name = clip(a?.name, 80);
    if (!name) continue;
    let slug = authorSlug(clip(a?.slug, 60) || name) || "author";
    while (seen.has(slug)) slug = `${slug}-2`;
    seen.add(slug);
    const rawExpertise = Array.isArray(a?.expertise) ? a.expertise : String(a?.expertise ?? "").split(",");
    const rawLinks = Array.isArray(a?.links) ? (a.links as RawLink[]) : [];
    out.push({
      id: clip(a?.id, 40) || `a${Date.now().toString(36)}${out.length}`,
      name,
      slug,
      role: clip(a?.role, 120),
      bio: clip(a?.bio, 1500),
      photo: localOrHttps(a?.photo),
      expertise: rawExpertise.map((x: unknown) => clip(x, 60)).filter(Boolean).slice(0, 12),
      links: rawLinks
        .map((l) => ({ label: clip(l?.label, 40), url: httpsUrl(l?.url) }))
        .filter((l) => l.url)
        .slice(0, 10),
    });
  }
  return out;
}

export async function readAuthors(): Promise<BlogAuthor[]> {
  try {
    const r = await sql<{ value: unknown }>("SELECT value FROM settings WHERE key = 'blog_authors'");
    return cleanAuthors(r[0]?.value);
  } catch {
    return [];
  }
}

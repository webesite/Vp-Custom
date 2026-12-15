/**
 * Presentation-only cleanup for content written in the admin editor (nothing is saved back):
 * ALL-CAPS headings become Title Case, inline style attributes and empty paragraphs go,
 * and a leading heading that repeats the section heading (or a bare "Collection guide" label) is dropped.
 */
const KEEP = new Set(["UAE", "JUUL", "MTL", "DTL", "RDL", "AED", "USB", "LED", "OXVA", "SMOK", "FAQ", "QR", "ID", "UK", "USA", "PG", "VG", "CBD", "COD", "DXB"]);
const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "vs", "with"]);

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "'");
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** "WHAT WE OFFER" → "What We Offer"; mixed-case text is left alone. */
export function fixCaps(text: string): string {
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length < 4) return text;
  // mixed case: only lower stray shouted small words ("JUUL 1 AND JUUL 2" → "JUUL 1 and JUUL 2")
  if (letters !== letters.toUpperCase()) return text.replace(/(?<=\S\s+)\b[A-Z]{2,4}\b/g, (w) => (SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w));
  let first = true;
  return text.replace(/[A-Za-z][A-Za-z'’]*/g, (w) => {
    const up = w.toUpperCase();
    let out: string;
    if (KEEP.has(up)) out = up;
    else if (up === "FAQS") out = "FAQs";
    else if (!first && SMALL.has(w.toLowerCase())) out = w.toLowerCase();
    else out = w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    first = false;
    return out;
  });
}

export function tidyHtml(html: string, sectionHeading = ""): string {
  if (!html) return html;
  let s = html
    .replace(/\sstyle="[^"]*"/gi, "")
    .replace(/<span>([\s\S]*?)<\/span>/gi, "$1")
    .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "");
  // drop a leading heading that only repeats the section heading or says "collection guide"
  const lead = s.match(/^\s*<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  if (lead) {
    const t = norm(textOf(lead[1]));
    if (t === "collection guide" || (sectionHeading && t === norm(sectionHeading))) s = s.slice(lead[0].length);
  }
  // ALL-CAPS headings → Title Case (text nodes only, tags untouched)
  s = s.replace(/(<h[1-6][^>]*>)([\s\S]*?)(<\/h[1-6]>)/gi, (_m, o: string, inner: string, c: string) =>
    o + inner.replace(/>([^<]+)</g, (_x, t: string) => `>${fixCaps(t)}<`).replace(/^([^<]+)/, (t) => fixCaps(t)) + c,
  );
  return s.trim();
}

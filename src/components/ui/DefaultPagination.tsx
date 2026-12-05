import type { Paginated } from "@/lib/data/collection";

/**
 * Port of Liquid `{{ paginate | default_pagination }}`:
 * `<span class="prev">…</span> <span class="page">…</span> <span class="page current">n</span> … <span class="next">…</span>`
 * (whitespace between spans matters for inline layout, so the markup is emitted as HTML).
 */
export function defaultPaginationHtml(p: Pick<Paginated<unknown>, "currentPage" | "pages">, path: string): string {
  if (p.pages <= 1) return "";
  const href = (n: number) => `${path}?page=${n}`;
  const parts: string[] = [];
  if (p.currentPage > 1) parts.push(`<span class="prev"><a href="${href(p.currentPage - 1)}" title="">« Previous</a></span>`);
  // Shopify shows first, last, and a window of 2 around the current page with "…" gaps.
  let gap = false;
  for (let n = 1; n <= p.pages; n++) {
    const near = Math.abs(n - p.currentPage) <= 2 || n === 1 || n === p.pages;
    if (!near) {
      if (!gap) parts.push(`<span class="deco">…</span>`);
      gap = true;
      continue;
    }
    gap = false;
    parts.push(n === p.currentPage ? `<span class="page current">${n}</span>` : `<span class="page"><a href="${href(n)}" title="">${n}</a></span>`);
  }
  if (p.currentPage < p.pages) parts.push(`<span class="next"><a href="${href(p.currentPage + 1)}" title="">Next »</a></span>`);
  return parts.join(" ");
}

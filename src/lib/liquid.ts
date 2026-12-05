/** Small ports of Liquid string filters used by section components. */

/** `strip_html` — drops tags (and script/style/comment content); entities stay encoded. */
export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "")
    .replace(/<[^>]*>/g, "");
}

/** `escape` */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** `newline_to_br` */
export const newlineToBr = (s: string) => s.replace(/\r?\n/g, "<br />\n");

/** `truncatewords: n` (keeps the input untouched when it is short enough). */
export function truncateWordsLiquid(text: string, n: number): string {
  const words = text.split(/[ \t\n\v\f\r]+/).filter(Boolean);
  return words.length > n ? words.slice(0, n).join(" ") + "..." : text;
}

/** Liquid `round: 1` printed like Liquid floats (always at least one decimal). */
export const liquidFloat = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

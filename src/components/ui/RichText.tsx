/**
 * Rich text helpers.
 *
 * Several theme sections print a richtext setting (which already contains
 * `<p>…</p>`) inside another `<p>`. Browsers split that into an empty `<p>`
 * (hidden by `p:empty`) plus the setting's own paragraphs, so the outer
 * classes never apply. `InlineParagraphs` reproduces that resulting DOM.
 */
export function splitParagraphs(html: string): string[] {
  const out: string[] = [];
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  let last = 0;
  while ((m = re.exec(html))) {
    const before = html.slice(last, m.index).trim();
    if (before) out.push(before);
    out.push(m[1]);
    last = re.lastIndex;
  }
  const rest = html.slice(last).trim();
  if (rest) out.push(rest);
  return out;
}

export function InlineParagraphs({ html, className }: { html: string; className?: string }) {
  if (!/<p\b/i.test(html)) return <p className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <>
      {/* The outer <p> closes at the first inner <p>; its whitespace keeps it out of p:empty. */}
      <p className={className}>{"\n"}</p>
      {splitParagraphs(html).map((p, i) => (
        <p key={i} dangerouslySetInnerHTML={{ __html: p }} />
      ))}
      {/* The outer </p> becomes an empty paragraph (hidden by p:empty). */}
      <p />
    </>
  );
}

export function Html({ html, as: Tag = "div", className }: { html: string; as?: "div" | "span" | "p"; className?: string }) {
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * Prints a setting the way Liquid `{{ section.settings.x }}` does: unescaped.
 * Plain text renders as text; values with markup are injected as HTML via a
 * `display: contents` span so layout/spacing is unaffected.
 */
export function RawSetting({ html }: { html: string }) {
  if (!/[<&]/.test(html)) return <>{html}</>;
  return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />;
}

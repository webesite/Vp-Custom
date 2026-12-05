/** `<script type="application/ld+json">` blocks (snippets/seo-schema.liquid output). `<` is escaped so text can't close the script. */
export function JsonLd({ data }: { data: Record<string, unknown>[] }) {
  return (
    <>
      {data.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\u003c") }} />
      ))}
    </>
  );
}

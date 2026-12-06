type LineLike = {
  variantTitle: string;
  defaultVariantOnly: boolean;
  options: { name: string; value: string }[];
  attributes: { key: string; value: string }[];
};

const isColour = (name: string) => /^colou?rs?$/i.test(name.trim());

/** What a customer sees under a cart line: chosen options (colour left out when it is hidden) and Flavour / Nicotine picks. */
export function lineChoices(l: LineLike, showColour: boolean): string {
  const opts = l.defaultVariantOnly
    ? []
    : l.options.length
      ? l.options.filter((o) => o.value && (showColour || !isColour(o.name))).map((o) => o.value)
      : showColour && l.variantTitle
        ? [l.variantTitle]
        : [];
  const attrs = l.attributes.filter((a) => a.value && !a.key.startsWith("_")).map((a) => `${a.key}: ${a.value}`);
  return [...opts, ...attrs].join(" · ");
}

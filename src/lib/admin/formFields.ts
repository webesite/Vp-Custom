import "server-only";
import { fromFormValue } from "./fields";
import { fstr } from "./action";

/**
 * Field form convention shared by the metafield and metaobject editors
 * (see components/admin/FieldInputs.tsx):
 *   t|<key>  field type        o|<key>  original form value
 *   f|<key>  submitted value   m|<key>  "1" = multi-value (refs / list select)
 *   r|<key>  rating scale max
 * Only fields whose value changed are returned, so untouched rich text is never
 * round-tripped through the HTML converter.
 */
export type ChangedField = { key: string; type: string; value: string | null };

export function changedFields(fd: FormData): ChangedField[] {
  const out: ChangedField[] = [];
  for (const [name, t] of fd.entries()) {
    if (!name.startsWith("t|") || typeof t !== "string") continue;
    const key = name.slice(2);
    const all = fd.getAll(`f|${key}`).filter((v): v is string => typeof v === "string");
    let raw: string;
    if (fstr(fd, `m|${key}`) === "1") raw = JSON.stringify(all.filter(Boolean));
    else raw = all[all.length - 1] ?? "";
    const orig = fstr(fd, `o|${key}`);
    if (raw.replace(/\r\n/g, "\n").trim() === orig.replace(/\r\n/g, "\n").trim()) continue;
    if (fstr(fd, `m|${key}`) === "1" && raw === "[]" && !orig) continue;
    let value: string | null;
    try {
      value = fromFormValue(t, raw, { ratingMax: fstr(fd, `r|${key}`) || undefined });
    } catch (e) {
      throw new Error(`${key}: ${(e as Error).message}`);
    }
    // list select values are already a JSON array
    out.push({ key, type: t, value: value === "[]" ? null : value });
  }
  return out;
}

import type { SchemaSetting } from "@/lib/theme/store";
import type { SettingValue } from "@/lib/theme/types";

const asString = (type: string, v: SettingValue): string => {
  if (v == null) return type === "checkbox" ? "false" : "";
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
};

/** One `{% schema %}` setting (tt|/to|/tv| convention read by actions/theme.ts). */
export function ThemeSettingInput({ path, s, value }: { path: string; s: SchemaSetting; value: SettingValue }) {
  if (s.type === "header") return <h3 style={{ margin: "14px 0 6px", fontSize: 14 }}>{s.content}</h3>;
  if (s.type === "paragraph") return <p className="hint">{s.content}</p>;
  if (!s.id) return null;
  const orig = asString(s.type, value);
  const name = `tv|${path}`;
  let control: React.ReactNode;
  switch (s.type) {
    case "checkbox":
      control = (
        <span className="check">
          <input type="hidden" name={name} value="false" />
          <input type="checkbox" name={name} value="true" defaultChecked={value === true || value === "true"} /> {s.label}
        </span>
      );
      break;
    case "textarea":
    case "html":
    case "liquid":
      control = <textarea name={name} defaultValue={orig} rows={4} className={s.type === "textarea" ? "" : "mono"} />;
      break;
    case "richtext":
    case "inline_richtext":
      control = <textarea name={name} defaultValue={orig} rows={s.type === "richtext" ? 5 : 2} />;
      break;
    case "number":
      control = <input type="number" name={name} defaultValue={orig} step="any" />;
      break;
    case "range":
      control = (
        <span className="row">
          <input type="number" name={name} defaultValue={orig} min={s.min} max={s.max} step={s.step ?? 1} style={{ maxWidth: 140 }} />
          <small className="muted">
            {s.min}–{s.max}
            {s.unit ?? ""}
          </small>
        </span>
      );
      break;
    case "select":
    case "radio":
      control = (
        <select name={name} defaultValue={orig}>
          {!s.options?.some((o) => o.value === orig) && <option value={orig}>{orig || "—"}</option>}
          {s.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "color":
    case "color_background":
      control = <input type="text" name={name} defaultValue={orig} placeholder="#000000" />;
      break;
    default:
      control = <input type="text" name={name} defaultValue={orig} placeholder={s.placeholder} />;
  }
  const hint =
    s.type === "image_picker" ? "shopify://shop_images/<filename> (upload under Admin → Files, then use its filename)" :
    s.type === "product" || s.type === "collection" || s.type === "page" || s.type === "blog" ? `${s.type} handle` :
    s.type === "product_list" || s.type === "collection_list" ? "Comma-separated handles" :
    s.type === "url" ? "/collections/…, https://… or shopify://…" : null;
  return (
    <label className="f">
      {s.type !== "checkbox" && (
        <span>
          {s.label ?? s.id} <small className="muted mono">{s.type}</small>
        </span>
      )}
      <input type="hidden" name={`tt|${path}`} value={s.type} />
      <input type="hidden" name={`to|${path}`} value={orig} />
      {control}
      {(s.info || hint) && <small>{s.info ?? hint}</small>}
    </label>
  );
}

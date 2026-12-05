import { widgetFor, toFormValue, refIds, isList, type FieldDef } from "@/lib/admin/fields";
import { RefPicker } from "./RefPicker";

export type EditableField = FieldDef & { formKey: string };

/**
 * Inputs for metafields / metaobject fields, following the t|/o|/f|/m|/r|
 * convention read by lib/admin/formFields.ts.
 */
export function FieldInputs({ fields, values, labels }: { fields: EditableField[]; values: Record<string, string | null | undefined>; labels: Record<string, string> }) {
  if (!fields.length) return <p className="muted">No field definitions.</p>;
  return (
    <>
      {fields.map((f) => (
        <FieldInput key={f.formKey} f={f} value={values[f.formKey]} labels={labels} />
      ))}
    </>
  );
}

function ratingMax(value: string | null | undefined): string {
  try {
    return value ? String((JSON.parse(value) as { scale_max?: string }).scale_max ?? "5.0") : "5.0";
  } catch {
    return "5.0";
  }
}

function FieldInput({ f, value, labels }: { f: EditableField; value: string | null | undefined; labels: Record<string, string> }) {
  const w = widgetFor(f);
  const k = f.formKey;
  const name = `f|${k}`;
  let control: React.ReactNode;
  let orig = toFormValue(f.type, value);
  let multi = false;

  switch (w) {
    case "textarea":
      control = <textarea name={name} defaultValue={orig} rows={4} />;
      break;
    case "richtext":
      control = <textarea name={name} defaultValue={orig} rows={8} className="prose" />;
      break;
    case "number":
      control = <input type="number" name={name} defaultValue={orig} step={f.type === "number_integer" ? 1 : "any"} />;
      break;
    case "boolean":
      orig = value === "true" ? "true" : "false";
      control = (
        <span className="check">
          <input type="hidden" name={name} value="false" />
          <input type="checkbox" name={name} value="true" defaultChecked={value === "true"} /> Yes
        </span>
      );
      break;
    case "color":
      control = <input type="text" name={name} defaultValue={orig} placeholder="#000000" />;
      break;
    case "url":
      control = <input type="url" name={name} defaultValue={orig} />;
      break;
    case "date":
      control = <input type="date" name={name} defaultValue={orig} />;
      break;
    case "datetime":
      control = <input type="text" name={name} defaultValue={orig} placeholder="2026-01-31T10:00:00Z" />;
      break;
    case "rating":
      control = <input type="number" name={name} defaultValue={orig} step="0.1" min="1" max={ratingMax(value)} />;
      break;
    case "select":
      if (isList(f.type)) {
        multi = true;
        let cur: string[] = [];
        try {
          cur = value ? (JSON.parse(value) as string[]) : [];
        } catch {}
        orig = JSON.stringify(cur);
        control = (
          <span className="checklist">
            {f.choices!.map((c) => (
              <label key={c}>
                <input type="checkbox" name={name} value={c} defaultChecked={cur.includes(c)} /> {c}
              </label>
            ))}
          </span>
        );
      } else {
        control = (
          <select name={name} defaultValue={orig}>
            <option value="">—</option>
            {f.choices!.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        );
      }
      break;
    case "product_refs":
    case "collection_refs":
    case "metaobject_refs":
    case "file_refs": {
      multi = true;
      const ids = refIds(f.type, value);
      orig = JSON.stringify(ids);
      control = (
        <RefPicker
          name={name}
          kind={w === "product_refs" ? "product" : w === "collection_refs" ? "collection" : w === "file_refs" ? "file" : "metaobject"}
          def={f.metaobjectDefinitionId}
          multiple={isList(f.type)}
          initial={ids.map((id) => ({ id, label: labels[id] ?? id }))}
        />
      );
      break;
    }
    case "json":
      control = <textarea name={name} defaultValue={orig} rows={5} className="mono" />;
      break;
    default:
      control = <input type="text" name={name} defaultValue={orig} />;
  }

  return (
    <label className="f">
      <span>
        {f.name}
        {f.required && " *"} <small className="muted mono">{k} · {f.type}</small>
      </span>
      <input type="hidden" name={`t|${k}`} value={f.type} />
      <input type="hidden" name={`o|${k}`} value={orig} />
      {multi && <input type="hidden" name={`m|${k}`} value="1" />}
      {w === "rating" && <input type="hidden" name={`r|${k}`} value={ratingMax(value)} />}
      {control}
      {f.description && <small>{f.description}</small>}
      {w === "richtext" && <small>HTML: &lt;p&gt;, &lt;h2&gt;–&lt;h6&gt;, &lt;ul&gt;/&lt;ol&gt;&lt;li&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;a href&gt;, &lt;br&gt;.</small>}
      {w === "file_refs" && <small>Upload new images under <a href="/admin/files">Files</a>.</small>}
    </label>
  );
}

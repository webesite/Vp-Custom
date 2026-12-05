import Link from "next/link";
import { notFound } from "next/navigation";
import { guard } from "@/lib/admin/guard";
import { metaobjectDefinitionByType, getMetaobject } from "@/lib/admin/metaobjects";
import { nodeLabels } from "@/lib/admin/products";
import { refIds, widgetFor } from "@/lib/admin/fields";
import { FieldInputs, type EditableField } from "@/components/admin/FieldInputs";
import { Notice, load, sp1, type SP } from "@/components/admin/ui";
import { Card, PageHeader } from "../../../_components/ui";
import { saveMetaobjectAction, createMetaobjectAction, deleteMetaobjectAction } from "../../../actions/metaobjects";

export const metadata = { title: "Edit entry" };

export default async function MetaobjectEntryPage({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: SP }) {
  await guard();
  const p = await params;
  const type = decodeURIComponent(p.type);
  const isNew = p.id === "new";
  if (!isNew && !/^\d+$/.test(p.id)) notFound();
  const sp = await searchParams;
  const base = `/admin/metaobjects/${encodeURIComponent(type)}`;
  const back = `${base}/${p.id}`;
  const [def, entry] = await Promise.all([
    load(() => metaobjectDefinitionByType(type)),
    isNew ? Promise.resolve({ data: null, error: null }) : load(() => getMetaobject(`gid://vappods/Metaobject/${p.id}`)),
  ]);
  const err = def.error || entry.error;
  if (!err && (!def.data || (!isNew && (!entry.data || entry.data.type !== type)))) notFound();

  const fields: EditableField[] = (def.data?.fields ?? []).map((f) => ({ ...f, formKey: f.key }));
  const values: Record<string, string | null> = Object.fromEntries(Object.entries(entry.data?.fields ?? {}).map(([k, v]) => [k, v.value]));
  const refs = fields.filter((f) => widgetFor(f).endsWith("_refs")).flatMap((f) => refIds(f.type, values[f.key]));
  const labels = (await load(() => nodeLabels([...new Set(refs)]))).data ?? {};

  return (
    <div className="space-y-4">
      <PageHeader
        title={isNew ? `New ${def.data?.name ?? type}` : (entry.data?.displayName ?? "Entry")}
        subtitle={`Metaobject: ${def.data?.name ?? type}`}
        actions={
          <Link
            href={base}
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            ← {def.data?.name ?? type}
          </Link>
        }
      />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || err || undefined} />
      {def.data && (
        <Card title={isNew ? "Entry details" : "Edit entry"}>
          <form action={isNew ? createMetaobjectAction : saveMetaobjectAction} className="space-y-4 p-5">
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="back" value={back} />
            {!isNew && <input type="hidden" name="id" value={entry.data!.id} />}
            {!isNew && <input type="hidden" name="oldHandle" value={entry.data!.handle} />}
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Handle</span>
              <input
                type="text"
                name="handle"
                defaultValue={entry.data?.handle ?? ""}
                placeholder={isNew ? "Generated from the display name if empty" : ""}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </label>
            <FieldInputs fields={fields} values={values} labels={labels} />
            <div className="flex justify-end pt-2">
              <button
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                type="submit"
              >
                {isNew ? "Create entry" : "Save entry"}
              </button>
            </div>
          </form>
        </Card>
      )}
      {!isNew && entry.data && (
        <Card title="Danger zone">
          <form action={deleteMetaobjectAction} className="space-y-3 p-5">
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="id" value={entry.data.id} />
            <p className="text-xs text-slate-500">Products that reference this entry will lose it.</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                name="confirm"
                placeholder="Type DELETE"
                className="w-44 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
              />
              <button
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                type="submit"
              >
                Delete entry
              </button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

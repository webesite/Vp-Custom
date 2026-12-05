import Link from "next/link";
import { notFound } from "next/navigation";
import { guard } from "@/lib/admin/guard";
import { isThemeFile } from "@/lib/admin/themeFiles";
import { readThemeFileFresh, parseThemeJson, getSectionSchema, getBlockSchema, type SectionSchema } from "@/lib/theme/store";
import type { TemplateJson } from "@/lib/theme/types";
import { ThemeSettingInput } from "@/components/admin/ThemeSettingInput";
import { Notice, load, sp1, type SP } from "@/components/admin/ui";
import { PageHeader } from "../../_components/ui";
import { saveThemeSectionAction } from "../../actions/theme";

export const metadata = { title: "Edit theme content" };

export default async function ThemeEditPage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const file = sp1(sp.file);
  if (!isThemeFile(file)) notFound();
  const open = sp1(sp.open);
  const back = `/admin/theme/edit?file=${encodeURIComponent(file)}`;
  const { data: raw, error } = await load(() => readThemeFileFresh(file));
  if (!raw && !error) notFound();
  let json: TemplateJson | null = null;
  try {
    json = raw ? parseThemeJson<TemplateJson>(raw) : null;
  } catch (e) {
    return <Notice err={`Cannot parse ${file}: ${(e as Error).message}`} />;
  }
  const order = json ? [...json.order, ...Object.keys(json.sections).filter((k) => !json!.order.includes(k))] : [];
  const schemas = new Map<string, SectionSchema | null>();
  for (const id of order) {
    const t = json!.sections[id].type;
    if (!schemas.has(t)) schemas.set(t, await getSectionSchema(t));
  }
  const blockSchema = async (sectionType: string, blockType: string) =>
    schemas.get(sectionType)?.blocks.find((b) => b.type === blockType) ?? (await getBlockSchema(blockType)) ?? null;

  const sections = await Promise.all(
    order.map(async (id) => {
      const s = json!.sections[id];
      const blockIds = s.block_order ?? Object.keys(s.blocks ?? {});
      const blocks = await Promise.all(
        blockIds
          .filter((b) => s.blocks?.[b])
          .map(async (bid) => ({ bid, b: s.blocks![bid], schema: await blockSchema(s.type, s.blocks![bid].type) }))
      );
      return { id, s, schema: schemas.get(s.type) ?? null, blocks };
    })
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={file}
        subtitle="Sections and blocks keep the layout of the original theme; their settings and on/off switches are edited here."
        actions={
          <Link
            href="/admin/theme"
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            ← Theme content
          </Link>
        }
      />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || error || undefined} />
      <div className="space-y-3">
        {sections.map(({ id, s, schema, blocks }) => (
          <details key={id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm" open={open === id}>
            <summary className="vm-sechead flex cursor-pointer items-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-slate-800">
              <span>{schema?.name ?? s.type}</span>
              {s.disabled && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">hidden</span>
              )}
              <small className="font-mono text-xs font-normal text-slate-400">{id}</small>
            </summary>
            <form action={saveThemeSectionAction} className="space-y-4 border-t border-slate-100 p-5">
              <input type="hidden" name="file" value={file} />
              <input type="hidden" name="section" value={id} />
              <input type="hidden" name="back" value={`${back}&open=${encodeURIComponent(id)}`} />
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="hidden" name="en|" value="0" />
                <input type="checkbox" name="en|" value="1" defaultChecked={!s.disabled} className="h-4 w-4 rounded accent-emerald-600" />
                Show this section
              </label>
              {!schema && <p className="text-xs text-slate-400">No schema found for “{s.type}” — settings are not editable.</p>}
              {schema?.settings.map((st, i) => (
                <ThemeSettingInput key={st.id ?? `h${i}`} path={st.id ?? ""} s={st} value={s.settings?.[st.id ?? ""]} />
              ))}
              {blocks.length > 0 && <h3 className="pt-2 text-sm font-semibold text-slate-800">Blocks</h3>}
              {blocks.map(({ bid, b, schema: bs }) => (
                <details key={bid} className="rounded-xl border border-slate-200 bg-slate-50/50">
                  <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold text-slate-700">
                    {bs?.name ?? b.type}{" "}
                    {b.disabled && <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">hidden</span>}{" "}
                    <small className="ml-1 font-normal text-slate-400">
                      {String(b.settings?.heading ?? b.settings?.title ?? b.settings?.question ?? b.settings?.text ?? "")
                        .replace(/<[^>]+>/g, "")
                        .slice(0, 60)}
                    </small>
                  </summary>
                  <div className="space-y-3 border-t border-slate-200/70 p-4">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                      <input type="hidden" name={`en|${bid}`} value="0" />
                      <input type="checkbox" name={`en|${bid}`} value="1" defaultChecked={!b.disabled} className="h-4 w-4 rounded accent-emerald-600" />
                      Show this block
                    </label>
                    {bs?.settings?.map((st, i) => (
                      <ThemeSettingInput key={st.id ?? `h${i}`} path={`${bid}|${st.id ?? ""}`} s={st} value={b.settings?.[st.id ?? ""]} />
                    ))}
                  </div>
                </details>
              ))}
              <div className="flex justify-end pt-2">
                <button
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                  type="submit"
                >
                  Save section
                </button>
              </div>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}

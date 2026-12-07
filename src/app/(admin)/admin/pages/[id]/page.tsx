import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { guard } from "@/lib/admin/guard";
import { sql } from "@/lib/db";
import { getPageById, type AdminPage } from "@/lib/admin/pages";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { Notice, load, sp1, type SP } from "@/components/admin/ui";
import { Card, PageHeader } from "../../_components/ui";
import { RichTextInput } from "../../_components/rich-text-input";
import { savePageAction, deletePageAction } from "../../actions/pages";

export const dynamic = "force-dynamic";
export const metadata = { title: `Edit page | ${ADMIN_BRAND.adminTitle}` };

/** page.<suffix>.json templates (from the database). */
async function templateSuffixes(): Promise<string[]> {
  const rows = await sql<{ filename: string }>("SELECT filename FROM theme_files WHERE filename LIKE 'templates/page.%.json'").catch(() => []);
  return rows
    .map((r) => /^templates\/page\.(.+)\.json$/.exec(r.filename)?.[1])
    .filter((s): s is string => Boolean(s))
    .sort();
}

export default async function PageEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await guard();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^\d+$/.test(id)) notFound();
  const sp = await searchParams;
  const res = isNew ? { data: null, error: null } : await load(() => getPageById(Number(id)));
  if (!isNew && !res.data && !res.error) notFound();
  const p: Partial<AdminPage> = res.data ?? {};
  const suffixes = await templateSuffixes();

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNew ? "New page" : p.title ?? "Page"}
        subtitle={isNew ? "Create a new storefront info page." : `/pages/${p.handle}`}
        actions={
          <div className="flex items-center gap-2">
            {!isNew && p.published && (
              <a
                href={`/pages/${p.handle}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25"
              >
                <ExternalLink size={13} /> View
              </a>
            )}
            <Link
              href="/admin/pages"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25"
            >
              <ArrowLeft size={14} /> Pages
            </Link>
          </div>
        }
      />

      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || res.error || undefined} />

      <form action={savePageAction} className="space-y-6">
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <input type="hidden" name="back" value={`/admin/pages/${id}`} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card title="Content">
              <div className="space-y-4 p-5 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Title</label>
                  <input type="text" name="title" defaultValue={p.title ?? ""} required className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Content</label>
                  <RichTextInput name="bodyHtml" defaultValue={p.bodyHtml ?? ""} placeholder="Write page content…" />
                  <p className="mt-1 text-xs text-slate-400">Shown by the default page template; custom templates use their own sections.</p>
                </div>
              </div>
            </Card>

            <Card title="SEO">
              <div className="space-y-4 p-5 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Page title</label>
                  <input type="text" name="seoTitle" defaultValue={p.seoTitle ?? ""} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Meta description</label>
                  <textarea name="seoDescription" defaultValue={p.seoDescription ?? ""} rows={3} className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card title="Publishing">
              <div className="space-y-4 p-5 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Visibility</label>
                  <select
                    name="visibility"
                    defaultValue={isNew || p.published ? "visible" : "hidden"}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="visible">Visible</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Handle</label>
                  <input
                    type="text"
                    name="handle"
                    defaultValue={p.handle ?? ""}
                    placeholder="from title if empty"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Template</label>
                  <select name="templateSuffix" defaultValue={p.templateSuffix ?? ""} className="w-full rounded-xl border border-slate-200 px-3 py-2">
                    <option value="">page (default)</option>
                    {suffixes.map((s) => (
                      <option key={s} value={s}>
                        page.{s}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  {isNew ? "Create page" : "Save page"}
                </button>
              </div>
            </Card>

            {!isNew && (
              <Card title="Danger zone">
                <form action={deletePageAction} className="space-y-3 p-5 text-sm">
                  <input type="hidden" name="id" value={id} />
                  <input type="text" name="confirm" placeholder="Type DELETE" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                  <button
                    type="submit"
                    className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Delete page
                  </button>
                </form>
              </Card>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

import Link from "next/link";
import { Plus, UserRound } from "lucide-react";
import { sql } from "@/lib/db";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { Card, PageHeader, dateTime } from "../_components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: `Blog | ${ADMIN_BRAND.adminTitle}` };

export default async function BlogListPage() {
  await guard();
  const rows = await sql<{
    id: string;
    title: string;
    handle: string;
    blog: string;
    published_at: Date | null;
    filename: string | null;
  }>(
    `SELECT a.id::text, a.title, a.handle, b.handle AS blog, a.published_at, f.filename
       FROM articles a
       JOIN blogs b ON b.id = a.blog_id
       LEFT JOIN files f ON f.id = a.image_file_id
      ORDER BY a.published_at DESC NULLS FIRST, a.id DESC`,
  );

  return (
    <>
      <PageHeader
        title="Blog"
        subtitle="Articles and buying guides."
        actions={
          <div className="flex gap-2">
            <Link
              href="/admin/articles/authors"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100"
            >
              <UserRound size={16} /> Authors
            </Link>
            <Link
              href="/admin/articles/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus size={16} /> New post
            </Link>
          </div>
        }
      />
      <Card>
        <ul className="divide-y divide-slate-100">
          {rows.map((a) => {
            const live = a.published_at !== null && a.published_at <= new Date();
            const img = a.filename ? `/media/${a.filename}` : null;
            return (
              <li key={a.id}>
                <Link href={`/admin/articles/${a.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" className="h-12 w-16 rounded-md border border-slate-200 object-cover" />
                  ) : (
                    <span className="h-12 w-16 rounded-md bg-slate-100" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-800">{a.title}</span>
                    <span className="block text-xs text-slate-400">
                      /blogs/{a.blog}/{a.handle}
                    </span>
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${live ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {live ? "Published" : a.published_at ? "Scheduled" : "Draft"}
                  </span>
                  <span className="hidden w-32 text-right text-xs text-slate-400 sm:block">
                    {a.published_at ? dateTime(a.published_at.toISOString()) : "—"}
                  </span>
                </Link>
              </li>
            );
          })}
          {!rows.length && <li className="px-5 py-10 text-center text-sm text-slate-400">No posts yet.</li>}
        </ul>
      </Card>
    </>
  );
}

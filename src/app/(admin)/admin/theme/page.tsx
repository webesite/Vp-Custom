import Link from "next/link";
import { guard } from "@/lib/admin/guard";
import { listThemeFiles } from "@/lib/admin/themeFiles";
import { Notice, sp1, type SP } from "@/components/admin/ui";
import { Card, PageHeader } from "../_components/ui";

export const metadata = { title: "Theme content" };

const label = (f: string) => {
  if (f === "sections/header-group.json") return "Header (all pages)";
  if (f === "sections/footer-group.json") return "Footer (all pages)";
  const t = f.replace(/^templates\/|\.json$/g, "");
  const [kind, suffix] = t.split(/\.(.*)/);
  const names: Record<string, string> = {
    index: "Home page",
    product: "Product",
    collection: "Collection",
    cart: "Cart",
    page: "Page",
    blog: "Blog",
    article: "Article",
    search: "Search",
    "404": "404 page",
    "list-collections": "Collections list",
    password: "Password",
  };
  return `${names[kind] ?? kind}${suffix ? ` · ${suffix}` : ""}`;
};

export default async function ThemePage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const files = await listThemeFiles();
  return (
    <div className="space-y-4">
      <PageHeader
        title="Theme content"
        subtitle="Edits the theme JSON (templates, header / footer groups) stored in the database. Saving refreshes the site."
      />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err)} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Template / Section group</th>
                <th className="px-4 py-3">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {files.map((f) => (
                <tr key={f} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    <Link href={`/admin/theme/edit?file=${encodeURIComponent(f)}`} className="text-emerald-700 hover:underline">
                      {label(f)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{f}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

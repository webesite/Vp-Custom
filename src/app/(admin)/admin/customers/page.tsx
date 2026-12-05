import Link from "next/link";
import { Download, Search, Users } from "lucide-react";
import { listCustomersV2 } from "@/lib/admin/customers-v2";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { Card, PageHeader, dateTime, money } from "../_components/ui";
import { Donut, Bars } from "../_components/charts";

export const dynamic = "force-dynamic";
export const metadata = { title: `Customers | ${ADMIN_BRAND.adminTitle}` };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const q = sp.q || "";
  const list = await listCustomersV2({ q, limit: 200 });

  const repeatCount = list.filter((c) => c.ordersCount > 1).length;
  const singleCount = list.filter((c) => c.ordersCount === 1).length;
  const zeroCount = list.filter((c) => c.ordersCount === 0).length;
  const marketingCount = list.filter((c) => c.acceptsMarketing).length;

  const cityMap = new Map<string, number>();
  for (const c of list) {
    const city = c.city || "Other";
    cityMap.set(city, (cityMap.get(city) || 0) + 1);
  }
  const topCities = [...cityMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value]) => ({ label, value }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="Customer profiles, repeat buyers, cities, and lifetime spend."
        actions={
          /* eslint-disable-next-line @next/next/no-html-link-for-pages */
          <a
            href="/admin/customers/export"
            download
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-emerald-950 hover:bg-amber-300"
          >
            <Download size={14} /> Export CSV
          </a>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="vm-tile vm-mint">
          <p className="text-xs font-semibold uppercase text-slate-500">Total customers</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{list.length}</p>
        </div>
        <div className="vm-tile vm-sky">
          <p className="text-xs font-semibold uppercase text-slate-500">Repeat buyers</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{repeatCount}</p>
        </div>
        <div className="vm-tile vm-lav">
          <p className="text-xs font-semibold uppercase text-slate-500">Marketing opted in</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{marketingCount}</p>
        </div>
        <div className="vm-tile vm-peach">
          <p className="text-xs font-semibold uppercase text-slate-500">Total lifetime value</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{money(list.reduce((s, c) => s + c.totalSpent, 0))}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Buyer segments">
          <div className="p-5">
            <Donut
              label="Customers"
              parts={[
                { name: "Repeat (2+)", value: repeatCount, color: "#10b981" },
                { name: "First-time (1)", value: singleCount, color: "#0ea5e9" },
                { name: "Leads (0)", value: zeroCount, color: "#cbd5e1" },
              ]}
            />
          </div>
        </Card>
        <Card title="Top cities">
          <div className="p-5">
            {topCities.length ? <Bars points={topCities} /> : <p className="py-8 text-center text-sm text-slate-400">No city data yet.</p>}
          </div>
        </Card>
      </div>

      <form method="get" className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, email, phone…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>
        <button type="submit" className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white">
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total spent</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    <Users className="mx-auto mb-2 text-slate-300" size={24} />
                    No customers found.
                  </td>
                </tr>
              ) : (
                list.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link href={`/admin/customers/${c.id}`} className="font-semibold text-emerald-700 hover:underline">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{c.email || "—"}</div>
                      <div className="text-slate-400">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{c.city || "—"}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{c.ordersCount}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{money(c.totalSpent)}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{dateTime(c.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

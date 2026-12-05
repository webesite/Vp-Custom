import Link from "next/link";
import { guard } from "@/lib/admin/guard";
import { listMessages } from "@/lib/admin/pages";
import { Notice, load, sp1, fmtDate, type SP } from "@/components/admin/ui";
import { PageHeader } from "../_components/ui";
import { markMessageAction, deleteMessageAction } from "../actions/pages";

export const metadata = { title: "Messages" };

/** Submissions of the storefront contact and wholesale forms (`contact_messages`). */
export default async function MessagesPage({ searchParams }: { searchParams: SP }) {
  await guard();
  const sp = await searchParams;
  const list = await load(() => listMessages());
  return (
    <div className="space-y-4">
      <PageHeader title="Messages" subtitle="Contact and wholesale form submissions from the storefront." />
      <Notice ok={sp1(sp.ok)} err={sp1(sp.err) || list.error || undefined} />
      {list.data && !list.data.length && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-400 shadow-sm">
          No messages yet. Contact and wholesale form submissions appear here.
        </div>
      )}
      {list.data?.map((m) => (
        <section
          key={m.id}
          className={`rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition ${m.readAt ? "opacity-75" : ""}`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-800">
              <Link href={`mailto:${m.email}`} className="text-emerald-700 hover:underline">
                {m.email}
              </Link>
              {!m.readAt && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  New
                </span>
              )}
            </h2>
            <span className="text-xs text-slate-400">
              {fmtDate(m.createdAt)}
              {m.page && (
                <>
                  {" · "}
                  <span className="font-mono text-slate-500">{m.page}</span>
                </>
              )}
            </span>
          </div>

          {Object.keys(m.fields).length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(m.fields).map(([k, v]) => (
                    <tr key={k} className="hover:bg-slate-50">
                      <th className="w-48 bg-slate-50 px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {k}
                      </th>
                      <td className="px-3.5 py-2 text-slate-700">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {m.body && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{m.body}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <form action={markMessageAction}>
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="read" value={m.readAt ? "false" : "true"} />
              <button
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                type="submit"
              >
                {m.readAt ? "Mark unread" : "Mark read"}
              </button>
            </form>
            <form action={deleteMessageAction}>
              <input type="hidden" name="id" value={m.id} />
              <button
                className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                type="submit"
              >
                Delete
              </button>
            </form>
          </div>
        </section>
      ))}
    </div>
  );
}

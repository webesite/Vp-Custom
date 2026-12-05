export default function AdminLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-8 w-48 rounded-lg bg-slate-200" />
      <div className="h-4 w-72 rounded bg-slate-100" />
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="space-y-3">
          <div className="h-10 w-full rounded-xl bg-slate-100" />
          <div className="h-10 w-full rounded-xl bg-slate-100" />
          <div className="h-10 w-2/3 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

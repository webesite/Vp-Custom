export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-7xl px-6 pb-20 pt-32">
      <div className="space-y-6 animate-pulse">
        <div className="h-4 w-32 rounded-full bg-zinc-200" />
        <div className="h-10 w-2/3 max-w-md rounded-xl bg-zinc-200" />
        <div className="h-4 w-1/2 max-w-sm rounded-lg bg-zinc-100" />
        <div className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-zinc-100 bg-white p-4">
              <div className="aspect-square w-full rounded-xl bg-zinc-100" />
              <div className="h-4 w-3/4 rounded bg-zinc-200" />
              <div className="h-4 w-1/3 rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

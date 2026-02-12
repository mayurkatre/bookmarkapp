export default function DashboardLoading() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
      <div className="mt-8 h-40 animate-pulse rounded-2xl bg-slate-200" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-20 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    </main>
  );
}

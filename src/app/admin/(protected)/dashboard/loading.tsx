export default function DashboardLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6">
        <div className="h-7 w-40 rounded-lg bg-bg-secondary" />
        <div className="mt-2 h-4 w-56 rounded-lg bg-bg-secondary" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-bg-secondary" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-20 rounded-lg bg-bg-secondary" />
                <div className="h-7 w-16 rounded-lg bg-bg-secondary" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

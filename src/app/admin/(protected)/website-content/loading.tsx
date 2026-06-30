export default function WebsiteContentLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6">
        <div className="h-7 w-48 rounded-lg bg-bg-secondary" />
        <div className="mt-2 h-4 w-64 rounded-lg bg-bg-secondary" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4">
            <div className="space-y-2 flex-1 mr-4">
              <div className="h-4 w-36 rounded-lg bg-bg-secondary" />
              <div className="h-8 w-full rounded-xl bg-bg-secondary" />
            </div>
            <div className="h-9 w-20 rounded-xl bg-bg-secondary shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

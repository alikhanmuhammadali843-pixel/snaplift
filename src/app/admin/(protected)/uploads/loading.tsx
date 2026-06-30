export default function UploadsLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 flex items-center justify-between">
        <div className="h-7 w-36 rounded-lg bg-bg-secondary" />
        <div className="h-9 w-28 rounded-xl bg-bg-secondary" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="aspect-[4/3] rounded-2xl bg-bg-secondary" />
        ))}
      </div>
    </div>
  );
}

"use client";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <html>
      <body className="flex min-h-screen flex-col items-center justify-center bg-bg-primary p-8">
        <h1 className="text-2xl font-bold text-fg-primary mb-2">Something went wrong</h1>
        <p className="text-sm text-fg-muted mb-6 text-center max-w-md">{error.message || "An unexpected error occurred."}</p>
        <button
          onClick={() => reset()}
          className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
        >
          Try Again
        </button>
      </body>
    </html>
  );
}

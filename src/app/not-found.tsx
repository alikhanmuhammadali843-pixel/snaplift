import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-primary p-8">
      <h1 className="text-6xl font-bold text-fg-primary tracking-tight">404</h1>
      <p className="mt-4 text-lg text-fg-muted text-center max-w-md">Page not found — the route you followed doesn&apos;t exist.</p>
      <Link
        href="/"
        className="mt-8 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
      >
        Back to Home
      </Link>
    </div>
  );
}

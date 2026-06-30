"use client";

import { useEffect, useMemo, useState } from "react";

interface UploadItem {
  id: string; original_filename: string; uploaded_at: string;
}

interface ExtractionItem {
  id: string; confidence: number; created_at: string;
}

interface StatsData {
  totalUploads: number; uploadsToday: number; totalExtractions: number;
  extractionsToday: number; recentUploads: UploadItem[]; recentExtractions: ExtractionItem[];
  totalPdfDownloads?: number;
}

function fmtDate(iso: string): string {
  try { return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch { return iso; }
}

export default function DashboardContent() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/stats");
        const d = await res.json();
        if (cancelled) return;
        if (d.success) setStats(d.stats);
      } catch {}
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const handleClearData = async () => {
    if (!confirm("This will permanently delete all uploads, extractions, settings, and download stats. This action cannot be undone. Are you sure?")) return;
    setClearing(true);
    try {
      await fetch("/api/admin/clear-data", { method: "POST" });
      window.location.reload();
    } catch { setClearing(false); }
  };

  const statCards = useMemo(() => {
    const base = [
      { label: "Images Uploaded", value: "—", sub: "0 today", icon: "M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12", color: "from-blue-500/10", iconColor: "text-blue-600", bg: "bg-blue-500/10" },
      { label: "Extractions Done", value: "—", sub: "0 today", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", color: "from-violet-500/10", iconColor: "text-violet-600", bg: "bg-violet-500/10" },
      { label: "Downloads", value: "—", sub: "all time", icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8", color: "from-emerald-500/10", iconColor: "text-emerald-600", bg: "bg-emerald-500/10" },
    ];
    if (!stats) return base;
    return [
      { ...base[0], value: `${stats.totalUploads}`, sub: `${stats.uploadsToday} today` },
      { ...base[1], value: `${stats.totalExtractions}`, sub: `${stats.extractionsToday} today` },
      { ...base[2], value: `${stats.totalPdfDownloads ?? 0}`, sub: "all time" },
    ];
  }, [stats]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-bold text-fg-primary">Dashboard</h1>
          <p className="text-sm text-fg-muted mt-0.5">{today}</p>
        </div>
      </div>

      {loading && <div className="mb-4 text-sm text-fg-muted">Loading...</div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((s) => (
          <div key={s.label} className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className={`absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-8 translate-x-8 bg-gradient-to-br ${s.color}`} />
            <div className="flex items-center gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.bg} ${s.iconColor}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={s.icon} />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-fg-muted uppercase tracking-wide">{s.label}</p>
                <p className="text-2xl font-bold text-fg-primary tabular-nums">{s.value}</p>
                <p className="text-[11px] text-fg-muted mt-0.5">{s.sub}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-fg-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-fg-muted"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            Recent Uploads
          </h2>
          {stats && stats.recentUploads.length > 0 ? (
            <div className="space-y-1">
              {stats.recentUploads.map((u, i) => (
                <div key={u.id} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm hover:bg-bg-secondary transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs text-fg-muted tabular-nums shrink-0">{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate text-fg-primary font-medium">{u.original_filename}</span>
                  </div>
                  <span className="text-xs text-fg-muted shrink-0">{fmtDate(u.uploaded_at)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-fg-muted/40 mb-3"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              <p className="text-sm text-fg-muted">No uploads yet.</p>
              <p className="text-xs text-fg-muted/60 mt-1">Images will appear here after upload.</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-fg-primary mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-fg-muted"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
            Recent Extractions
          </h2>
          {stats && stats.recentExtractions.length > 0 ? (
            <div className="space-y-1">
              {stats.recentExtractions.map((e, i) => (
                <div key={e.id} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm hover:bg-bg-secondary transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs text-fg-muted tabular-nums shrink-0">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`h-2 w-2 rounded-full shrink-0 ${e.confidence >= 90 ? "bg-green-500" : e.confidence >= 70 ? "bg-yellow-500" : "bg-red-500"}`} />
                    <span className="font-medium text-fg-primary">{Math.round(e.confidence)}%</span>
                  </div>
                  <span className="text-xs text-fg-muted shrink-0">{fmtDate(e.created_at)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-fg-muted/40 mb-3"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <p className="text-sm text-fg-muted">No extractions yet.</p>
              <p className="text-xs text-fg-muted/60 mt-1">Extracted text will appear here.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <button
          onClick={handleClearData}
          disabled={clearing}
          className="flex items-center gap-2 rounded-xl border border-error/30 px-5 py-2.5 text-sm font-medium text-error hover:bg-error/5 transition-colors disabled:opacity-50"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          {clearing ? "Clearing..." : "Clean Data"}
        </button>
      </div>
    </div>
  );
}

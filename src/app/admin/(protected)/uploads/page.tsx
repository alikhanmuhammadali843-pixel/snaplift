"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";

interface UploadRow {
  id: string;
  original_filename: string;
  file_size: number;
  uploaded_at: string;
  preview_url: string;
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch { return iso; }
}

export default function UploadsPage() {
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [search, setSearch] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const perPage = 20;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        params.set("page", page.toString());
        const res = await fetch(`/api/admin/uploads?${params}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success) { setUploads(data.data); setTotal(data.total); }
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [search, page]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <h1 className="text-xl font-bold text-fg-primary">Uploaded Images</h1>
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by filename..."
          className="rounded-xl border border-border bg-bg-secondary px-4 py-2 text-sm text-fg-primary placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-accent w-64 max-w-full"
        />
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-sm overflow-x-auto">
        {loading && uploads.length === 0 ? (
          <div className="p-8 text-center text-sm text-fg-muted">Loading...</div>
        ) : uploads.length === 0 ? (
          <div className="p-8 text-center text-sm text-fg-muted">{search ? "No uploads match your search." : "No uploads yet."}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-semibold text-fg-muted uppercase tracking-wider">
                <th className="px-4 py-3.5 w-12" />
                <th className="px-4 py-3.5">File Name</th>
                <th className="px-4 py-3.5 hidden sm:table-cell">Size</th>
                <th className="px-4 py-3.5 hidden sm:table-cell">Date</th>
                <th className="px-4 py-3.5 w-20" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {uploads.map((u) => (
                <tr key={u.id} className="hover:bg-bg-secondary/50 transition-colors">
                  <td className="px-4 py-3.5">
                    {u.preview_url ? (
                      <Image src={u.preview_url} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover border border-border" unoptimized />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-bg-secondary border border-border" />
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-fg-primary max-w-[220px] truncate">{u.original_filename}</td>
                  <td className="px-4 py-3.5 text-fg-muted hidden sm:table-cell tabular-nums">{fmtSize(u.file_size)}</td>
                  <td className="px-4 py-3.5 text-fg-muted hidden sm:table-cell whitespace-nowrap tabular-nums">{fmtDate(u.uploaded_at)}</td>
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/uploads/${u.id}`} className="text-accent hover:text-accent-hover text-xs font-medium transition-colors">
                      View &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {total > 0 && <p className="text-xs text-fg-muted mt-3">{total} image{total !== 1 ? "s" : ""} total</p>}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-lg px-3.5 py-1.5 text-sm border border-border disabled:opacity-30 hover:bg-bg-secondary transition-colors">Prev</button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 2, totalPages - 4));
            const p = start + i;
            if (p > totalPages) return null;
            return (
              <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-sm transition-colors ${p === page ? "bg-accent text-white" : "border border-border text-fg-secondary hover:bg-bg-secondary"}`}>{p}</button>
            );
          })}
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="rounded-lg px-3.5 py-1.5 text-sm border border-border disabled:opacity-30 hover:bg-bg-secondary transition-colors">Next</button>
        </div>
      )}
    </div>
  );
}

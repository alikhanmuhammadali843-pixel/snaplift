"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface Extraction {
  id: string;
  confidence: number;
  text_length: number;
  line_count: number;
  created_at: string;
}

interface UploadDetail {
  id: string;
  original_filename: string;
  file_size: number;
  uploaded_at: string;
  preview_url: string;
  extractions: Extraction[];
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

export default function UploadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [upload, setUpload] = useState<UploadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/uploads/${id}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success) setUpload(data.upload);
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("Delete this upload and its storage file? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/uploads/${id}`, { method: "DELETE" });
      router.push("/admin/uploads");
    } catch { setDeleting(false); }
  };

  if (loading) return <div className="text-sm text-fg-muted p-8 text-center">Loading...</div>;
  if (!upload) return <div className="text-sm text-fg-muted p-8 text-center">Upload not found.</div>;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Link href="/admin/uploads" className="text-sm text-fg-muted hover:text-fg-primary">&larr; Uploads</Link>
        <span className="text-fg-muted">/</span>
        <h1 className="text-xl font-bold text-fg-primary truncate max-w-[400px]">{upload.original_filename}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface shadow-sm overflow-hidden">
          {upload.preview_url ? (
            <Image src={upload.preview_url} alt={upload.original_filename} width={800} height={600} className="w-full h-auto object-contain" unoptimized />
          ) : (
            <div className="h-48 flex items-center justify-center text-fg-muted text-sm">No preview</div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-fg-primary mb-3">Details</h2>
            <dl className="space-y-2 text-sm">
              {[
                ["Filename", upload.original_filename],
                ["Size", fmtSize(upload.file_size)],
                ["Uploaded", fmtDate(upload.uploaded_at)],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-4">
                  <dt className="w-24 shrink-0 text-fg-muted">{k}</dt>
                  <dd className="text-fg-primary break-all">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-fg-primary mb-3">Text Scans ({upload.extractions.length})</h2>
            {upload.extractions.length === 0 ? (
              <p className="text-sm text-fg-muted">No extractions yet.</p>
            ) : (
              <div className="space-y-2">
                {upload.extractions.map((e) => (
                  <div key={e.id} className="flex items-center justify-between rounded-xl bg-bg-secondary px-3 py-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${e.confidence >= 90 ? "bg-green-500" : e.confidence >= 70 ? "bg-yellow-500" : "bg-red-500"}`} />
                      <span className="font-medium text-fg-primary">{Math.round(e.confidence)}%</span>
                    </div>
                    <span className="text-xs text-fg-muted">{fmtDate(e.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-full rounded-xl bg-error px-4 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete Image"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSupabaseClient } from "@/lib/supabase/client";

const db = () => getSupabaseClient();
const STORAGE_BUCKET = "launchshot";

function warn(msg: string, err?: unknown) {
  console.warn(`[admin.service] ${msg}`, err || "");
}

// --- Storage-backed persistence (used when DB tables don't exist) ---

export async function readStorageJSON<T>(path: string): Promise<T[]> {
  try {
    const { data, error } = await db().storage.from(STORAGE_BUCKET).download(path);
    if (error || !data) return [];
    const text = await data.text();
    return JSON.parse(text) as T[];
  } catch { return []; }
}

export async function writeStorageJSON(path: string, data: any[]): Promise<boolean> {
  try {
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const { error } = await db().storage.from(STORAGE_BUCKET).upload(path, blob, { upsert: true, contentType: "application/json" });
    return !error;
  } catch { return false; }
}

const writeQueues = new Map<string, Promise<boolean>>();

export async function appendStorageJSON<T>(path: string, item: T): Promise<boolean> {
  const prev = writeQueues.get(path) || Promise.resolve(true);
  const next = prev
    .then(() => readStorageJSON<T>(path))
    .catch(() => readStorageJSON<T>(path))
    .then(async (existing) => {
      existing.push(item);
      return writeStorageJSON(path, existing);
    });
  writeQueues.set(path, next);
  return next;
}

interface UploadRecord {
  id: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  image_width: number;
  image_height: number;
  uploaded_at: string;
}

interface ExtractionRecord {
  id: string;
  upload_id: string | null;
  confidence: number;
  text_length: number;
  line_count: number;
  duration_ms: number;
  created_at: string;
}

// Storage-only mode — DB tables are not available in this environment.
// When tables are created via Supabase Dashboard, set USE_DATABASE=true in env.
const USE_DATABASE = process.env.USE_DATABASE === "true";

function dbFrom(table: string) {
  return (db().from(table) as any);
}

// --- Public API ---

export async function trackUpload(
  storagePath: string,
  filename: string,
  mimeType: string,
  fileSize: number,
  width: number,
  height: number
) {
  const record: UploadRecord = {
    id: crypto.randomUUID?.() || `${Date.now()}_${Math.random()}`,
    storage_path: storagePath,
    original_filename: filename,
    mime_type: mimeType,
    file_size: fileSize,
    image_width: width,
    image_height: height,
    uploaded_at: new Date().toISOString(),
  };
  try {
    const { error } = await dbFrom("uploads").insert({
      storage_path: storagePath,
      original_filename: filename,
      mime_type: mimeType,
      file_size: fileSize,
      image_width: width,
      image_height: height,
    });
    if (error) await appendStorageJSON("admin/uploads.json", record);
  } catch {
    await appendStorageJSON("admin/uploads.json", record);
  }
}

export async function trackExtraction(
  uploadId: string,
  confidence: number,
  textLength: number,
  lineCount: number,
  durationMs: number
) {
  let dbId: string | null = null;
  try {
    const { data } = await dbFrom("uploads")
      .select("id")
      .eq("storage_path", uploadId)
      .limit(1);
    dbId = data?.[0]?.id || null;
    const { error } = await dbFrom("extractions").insert({
      upload_id: dbId,
      confidence,
      text_length: textLength,
      line_count: lineCount,
      duration_ms: durationMs,
    });
    if (!error) return;
  } catch { warn("operation failed"); }

  // Storage fallback
  const record: ExtractionRecord = {
    id: crypto.randomUUID?.() || `${Date.now()}_${Math.random()}`,
    upload_id: dbId || uploadId,
    confidence,
    text_length: textLength,
    line_count: lineCount,
    duration_ms: durationMs,
    created_at: new Date().toISOString(),
  };
  await appendStorageJSON("admin/extractions.json", record);
}

export async function trackPdfDownload() {
  const path = "admin/stats.json";
  const prev = writeQueues.get(path) || Promise.resolve(true);
  const next = prev
    .then(() => readStorageJSON<{ pdfDownloads: number }>(path))
    .catch(() => readStorageJSON<{ pdfDownloads: number }>(path))
    .then(async (existing) => {
      const current: { pdfDownloads: number } = existing.length > 0 ? existing[0] : { pdfDownloads: 0 };
      current.pdfDownloads = (current.pdfDownloads || 0) + 1;
      return writeStorageJSON(path, [current]);
    });
  writeQueues.set(path, next);
  await next;
}

export async function getPdfDownloadCount(): Promise<number> {
  const all = await readStorageJSON<{ pdfDownloads: number }>("admin/stats.json");
  return all.length > 0 ? (all[0].pdfDownloads || 0) : 0;
}

export async function getPublicSettings(): Promise<Record<string, string>> {
  const defaults: Record<string, string> = {
    site_name: "SnapLift - Extract Text from Screenshots",
    homepage_heading: "SnapLift",
    homepage_description: "Extract Text from Screenshots.",
    author_name: "Ali Khan",
    author_tagline: "Software Engineer",
    author_image_url: "/myimage.png",
  };
  for (let i = 1; i <= 8; i++) {
    defaults[`feature_${i}_title`] = "";
    defaults[`feature_${i}_desc`] = "";
  }
  try {
    const settings = await readStorageJSON<{ key: string; value: string }>("admin/settings.json");
    const result: Record<string, string> = { ...defaults };
    for (const s of settings) {
      result[s.key] = s.value;
    }
    return result;
  } catch { return defaults; }
}

export async function getStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = today.toISOString();
  if (USE_DATABASE) {
    const count = async (table: string, dateCol?: string) => {
      try {
        let q = dbFrom(table).select("*", { count: "exact", head: true });
        if (dateCol) q = q.gte(dateCol, todayIso);
        const { count: c } = await q;
        return c || 0;
      } catch { return 0; }
    };

    const [uploadsTotal, uploadsToday, extractionsTotal, extractionsToday, avgConf, recentUploads, recentExtractions] =
      await Promise.all([
        count("uploads"), count("uploads", "uploaded_at"),
        count("extractions"), count("extractions", "created_at"),
        (async () => {
          try {
            const { data } = await dbFrom("extractions").select("confidence");
            if (!data || data.length === 0) return 0;
            return Math.round(data.reduce((a: number, b: any) => a + b.confidence, 0) / data.length);
          } catch { return 0; }
        })(),
        (async () => {
          try {
            const { data } = await dbFrom("uploads")
              .select("id, original_filename, file_size, uploaded_at")
              .order("uploaded_at", { ascending: false }).limit(5);
            return data || [];
          } catch { return []; }
        })(),
        (async () => {
          try {
            const { data } = await dbFrom("extractions")
              .select("id, confidence, text_length, line_count, created_at")
              .order("created_at", { ascending: false }).limit(5);
            return data || [];
          } catch { return []; }
        })(),
      ]);

    let storageUsed = 0;
    try {
      const { data: storageData } = await db().storage.from(STORAGE_BUCKET).list("uploads");
      storageUsed = (storageData || []).reduce((s: number, f: any) => s + (f.metadata?.size || 0), 0);
    } catch { warn("operation failed"); }
    const totalPdfDownloads = await getPdfDownloadCount();

    return { totalUploads: uploadsTotal, uploadsToday, totalExtractions: extractionsTotal, extractionsToday, avgConfidence: avgConf, storageUsed, recentUploads, recentExtractions, totalPdfDownloads };
  }

  // Storage fallback
  const uploads = await readStorageJSON<UploadRecord>("admin/uploads.json");
  const extractions = await readStorageJSON<ExtractionRecord>("admin/extractions.json");

  const totalUploads = uploads.length;
  const uploadsToday = uploads.filter(u => u.uploaded_at >= todayIso).length;
  const totalExtractions = extractions.length;
  const extractionsToday = extractions.filter(e => e.created_at >= todayIso).length;
  const avgConfidence = extractions.length > 0
    ? Math.round(extractions.reduce((a, e) => a + e.confidence, 0) / extractions.length)
    : 0;
  const storageUsed = uploads.reduce((a, u) => a + u.file_size, 0);
  const recentUploads = [...uploads].sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at)).slice(0, 5);
  const recentExtractions = [...extractions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  const totalPdfDownloads = await getPdfDownloadCount();

  return { totalUploads, uploadsToday, totalExtractions, extractionsToday, avgConfidence, storageUsed, recentUploads, recentExtractions, totalPdfDownloads };
}

export async function getUploads(search?: string, page = 1, perPage = 20) {
  if (USE_DATABASE) {
    try {
      const from = (page - 1) * perPage;
      let q = dbFrom("uploads")
        .select("id, storage_path, original_filename, file_size, image_width, image_height, uploaded_at", { count: "exact" })
        .order("uploaded_at", { ascending: false })
        .range(from, from + perPage - 1);
      if (search) q = q.ilike("original_filename", `%${search}%`);
      const { data, count, error } = await q;
      if (!error) {
        const enriched = await Promise.all((data || []).map(async (u: any) => {
          let url = "";
          try {
            const { data: pub } = db().storage.from(STORAGE_BUCKET).getPublicUrl(u.storage_path);
            url = pub?.publicUrl || "";
          } catch { warn("operation failed"); }
          return { ...u, preview_url: url };
        }));
        return { data: enriched, total: count || 0, page, perPage };
      }
    } catch { warn("DB uploads select failed"); }
  }

  // Storage fallback
  let list = await readStorageJSON<UploadRecord>("admin/uploads.json");
  if (search) list = list.filter(u => u.original_filename.toLowerCase().includes(search.toLowerCase()));
  list.sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at));
  const total = list.length;
  const from = (page - 1) * perPage;
  const sliced = list.slice(from, from + perPage).map(u => ({
    ...u,
    preview_url: `https://placehold.co/${u.image_width || 400}x${u.image_height || 300}/2563eb/ffffff?text=${encodeURIComponent(u.original_filename?.replace(/\.[^.]+$/, "") || "img")}`,
  }));
  return { data: sliced, total, page, perPage };
}

export async function getUpload(id: string) {
  if (USE_DATABASE) {
    try {
      const { data: upload, error } = await dbFrom("uploads").select("*").eq("id", id).limit(1).single();
      if (!error && upload) {
        const { data: pub } = db().storage.from(STORAGE_BUCKET).getPublicUrl(upload.storage_path);
        upload.preview_url = pub?.publicUrl || "";
        const { data: extractions } = await dbFrom("extractions").select("*").eq("upload_id", id).order("created_at", { ascending: false });
        return { ...upload, extractions: extractions || [] };
      }
    } catch { warn("operation failed"); }
  }

  const uploads = await readStorageJSON<UploadRecord>("admin/uploads.json");
  const extractions = await readStorageJSON<ExtractionRecord>("admin/extractions.json");
  const upload = uploads.find(u => u.id === id);
  if (!upload) return null;
  return {
    ...upload,
    preview_url: `https://placehold.co/${upload.image_width || 400}x${upload.image_height || 300}/2563eb/ffffff?text=${encodeURIComponent(upload.original_filename?.replace(/\.[^.]+$/, "") || "img")}`,
    extractions: extractions.filter(e => e.upload_id === id || e.upload_id === upload.storage_path),
  };
}

export async function deleteUpload(id: string) {
  if (USE_DATABASE) {
    try {
      const { data: upload } = await dbFrom("uploads").select("storage_path").eq("id", id).limit(1).single();
      if (upload) {
        await db().storage.from(STORAGE_BUCKET).remove([upload.storage_path]);
        await dbFrom("uploads").delete().eq("id", id);
        return true;
      }
    } catch { warn("operation failed"); }
  }

  const uploads = await readStorageJSON<UploadRecord>("admin/uploads.json");
  const idx = uploads.findIndex(u => u.id === id);
  if (idx === -1) return false;
  uploads.splice(idx, 1);
  await writeStorageJSON("admin/uploads.json", uploads);

  let extractions = await readStorageJSON<ExtractionRecord>("admin/extractions.json");
  extractions = extractions.filter(e => e.upload_id !== id);
  await writeStorageJSON("admin/extractions.json", extractions);

  return true;
}

export async function getExtractions(page = 1, perPage = 20, filters?: { confidence?: number; dateFrom?: string; dateTo?: string }) {
  if (USE_DATABASE) {
    try {
      const from = (page - 1) * perPage;
      let q = dbFrom("extractions")
        .select("id, upload_id, confidence, text_length, line_count, duration_ms, created_at, upload:uploads!inner(original_filename, storage_path)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, from + perPage - 1);
      if (filters?.confidence) q = q.gte("confidence", filters.confidence);
      if (filters?.dateFrom) q = q.gte("created_at", filters.dateFrom);
      if (filters?.dateTo) q = q.lte("created_at", filters.dateTo);
      const { data, count } = await q;
      return { data: data || [], total: count || 0, page, perPage };
    } catch { warn("operation failed"); }
  }

  let list = await readStorageJSON<ExtractionRecord>("admin/extractions.json");
  if (filters?.confidence) list = list.filter(e => e.confidence >= filters.confidence!);
  if (filters?.dateFrom) list = list.filter(e => e.created_at >= filters.dateFrom!);
  if (filters?.dateTo) list = list.filter(e => e.created_at <= filters.dateTo!);
  list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const total = list.length;
  const from = (page - 1) * perPage;
  const uploads = await readStorageJSON<UploadRecord>("admin/uploads.json");
  const sliced = list.slice(from, from + perPage).map(e => {
    const up = uploads.find(u => u.id === e.upload_id || u.storage_path === e.upload_id);
    return { ...e, upload: up ? { original_filename: up.original_filename, storage_path: up.storage_path } : null };
  });
  return { data: sliced, total, page, perPage };
}

export async function getSettings() {
  if (USE_DATABASE) {
    try {
      const { data, error } = await dbFrom("admin_settings").select("key, value").order("key");
      if (!error && data) return data;
    } catch { warn("operation failed"); }
  }

  const settings = await readStorageJSON<{ key: string; value: string }>("admin/settings.json");
  if (settings.length === 0) {
    const defaults: { key: string; value: string }[] = [
      { key: "max_file_size", value: "10" },
      { key: "accepted_formats", value: "image/png,image/jpeg,image/webp" },
      { key: "min_dimension", value: "200" },
      { key: "site_name", value: "SnapLift - Extract Text from Screenshots" },
      { key: "homepage_heading", value: "SnapLift" },
      { key: "homepage_description", value: "Extract Text from Screenshots." },
      { key: "author_name", value: "Ali Khan" },
      { key: "author_tagline", value: "Software Engineer" },
      { key: "author_image_url", value: "/myimage.png" },
      { key: "feature_1_title", value: "Batch Upload" },
      { key: "feature_1_desc", value: "Upload up to 6 screenshots in one session." },
      { key: "feature_2_title", value: "Fast OCR" },
      { key: "feature_2_desc", value: "Extract English text quickly with no external API." },
      { key: "feature_3_title", value: "Copy & Share" },
      { key: "feature_3_desc", value: "Copy with one click, share to WhatsApp, LinkedIn, or Gmail." },
      { key: "feature_4_title", value: "Export to PDF" },
      { key: "feature_4_desc", value: "Save your extracted text as a clean PDF document." },
      { key: "feature_5_title", value: "Privacy First" },
      { key: "feature_5_desc", value: "All processing runs locally via Tesseract.js." },
      { key: "feature_6_title", value: "Clean Output" },
      { key: "feature_6_desc", value: "No code, URLs, or noise — just readable text." },
      { key: "feature_7_title", value: "Flexible Format" },
      { key: "feature_7_desc", value: "Choose plain text, paragraph, lines, or bullet list." },
      { key: "feature_8_title", value: "Saves Time" },
      { key: "feature_8_desc", value: "Stop typing. Extract, edit, and share in seconds." },
    ];
    await writeStorageJSON("admin/settings.json", defaults);
    return defaults;
  }
  return settings;
}

export async function updateSettings(entries: { key: string; value: string }[]) {
  if (USE_DATABASE) {
    try {
      for (const e of entries) {
        const { error } = await dbFrom("admin_settings").upsert({ key: e.key, value: e.value }, { onConflict: "key" });
        if (error) throw error;
      }
      return true;
    } catch { return false; }
  }

  // Get existing, merge, save
  const existing = await readStorageJSON<{ key: string; value: string }>("admin/settings.json");
  for (const e of entries) {
    const idx = existing.findIndex(x => x.key === e.key);
    if (idx >= 0) existing[idx] = e;
    else existing.push(e);
  }
  return writeStorageJSON("admin/settings.json", existing);
}

export async function clearAllData() {
  const files = ["admin/uploads.json", "admin/extractions.json", "admin/settings.json", "admin/stats.json"];
  const bucket = db().storage.from(STORAGE_BUCKET);
  let ok = true;
  for (const path of files) {
    try {
      const { data: exists } = await bucket.download(path);
      if (exists) {
        const { error } = await bucket.remove([path]);
        if (error) ok = false;
      }
    } catch { /* file may not exist — skip */ }
  }
  return ok;
}

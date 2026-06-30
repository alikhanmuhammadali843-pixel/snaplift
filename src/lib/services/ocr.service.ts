import { getSupabaseClient } from "@/lib/supabase/client";
import { createWorker } from "tesseract.js";
import sharp from "sharp";

export interface OcrResult {
  text: string;
  confidence: number;
}

const OCR_TIMEOUT_MS = 60_000;
let worker: Awaited<ReturnType<typeof createWorker>> | null = null;

async function getWorker() {
  if (worker) return worker;
  worker = await createWorker("eng");
  return worker;
}

const MAX_DIMENSION = 2000;

async function preprocessImage(buffer: Buffer): Promise<Buffer> {
  const img = sharp(buffer);
  const meta = await img.metadata();
  if (!meta.width || !meta.height) return buffer;

  let w = meta.width;
  let h = meta.height;
  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    if (w > h) { w = MAX_DIMENSION; h = Math.round((meta.height / meta.width) * MAX_DIMENSION); }
    else { h = MAX_DIMENSION; w = Math.round((meta.width / meta.height) * MAX_DIMENSION); }
  }

  return img.resize(w, h, { fit: "inside", withoutEnlargement: true }).grayscale().png().toBuffer();
}

function isCodeOrNoise(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();

  const codePatterns = [
    /^[{}[\];]/,
    /^\/\//, /^\/\*/, /^\*/,
    /^import\s/, /^export\s/, /^const\s/, /^let\s/, /^var\s/,
    /^function/, /^class\s/, /^interface/, /^type\s/,
    /^</, /^\{/, /^\[/,
    /^def\s/, /^public\s/, /^private\s/, /^protected\s/, /^return\s/,
    /^if\s*\(/, /^else/, /^for\s*\(/, /^while\s*\(/,
    /=>/,
    /\/\/.+/, /\/\*.+\*\//,
    /\.(tsx?|jsx?|css|html|json|md|py|java|cpp|h|cs|go|rs|rb|php|swift|kt)$/,
    /\s(tsx?|jsx?|css|html|json|md|py|java|cpp|h|cs|go|rs|rb|php|swift|kt)$/,
    /^\s*[-*]\s+\[[\sx]\]/, /^#+\s/, /^>\s/, /^```/,
    /\\[a-z]/, /\/[a-z]+\./,
  ];

  for (const pattern of codePatterns) {
    if (pattern.test(trimmed)) return true;
  }

  if (/^[A-Z]:\\|\/home\/|\/Users\/|\.\/|\.\.\/|~\/|node_modules|package\.json|tsconfig/i.test(trimmed)) return true;
  if (lower.includes("license mit") || lower.includes("apache license") || lower.includes("mit license")) return true;
  if (/copyright\s+©/i.test(trimmed)) return true;

  return false;
}

function filterOcrText(rawText: string): string {
  const lines = rawText.split("\n");
  const filtered: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length < 1) continue;
    if (isCodeOrNoise(line)) continue;
    filtered.push(trimmed);
  }

  let result = filtered.join("\n");
  result = result.replace(/\n{3,}/g, "\n\n");
  return result.trim();
}

export async function extractTextFromImage(storagePath: string): Promise<OcrResult> {
  const supabase = getSupabaseClient();

  const { data: imageData, error: downloadError } = await supabase.storage
    .from("launchshot")
    .download(storagePath);

  if (downloadError || !imageData) {
    throw new Error(`Failed to load image: ${downloadError?.message}`);
  }

  const arrayBuf = await imageData.arrayBuffer();
  const imageBuffer = Buffer.from(arrayBuf);
  const ocrBuffer = await preprocessImage(imageBuffer);

  const w = await getWorker();

  const result = await Promise.race([
    w.recognize(ocrBuffer).then(({ data }) => data),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("OCR timed out")), OCR_TIMEOUT_MS)
    ),
  ]);

  const rawText = result.text.trim();
  const text = filterOcrText(rawText);

  return {
    text: text || rawText,
    confidence: result.confidence,
  };
}

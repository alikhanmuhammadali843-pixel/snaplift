import { v4 as uuidv4 } from "uuid";

export function generateStorageFilename(
  originalName: string,
  prefix: "uploads" | "exports"
): string {
  const ext = originalName.split(".").pop()?.toLowerCase() ?? "png";
  const timestamp = Date.now();
  const uniqueId = uuidv4();
  return `${prefix}/${uniqueId}-${timestamp}.${ext}`;
}

export function sanitizeFilename(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .toLowerCase();
}

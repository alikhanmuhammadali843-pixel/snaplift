import { ACCEPTED_FORMATS, MAX_FILE_SIZE } from "@/lib/constants";

export interface FileValidationResult {
  valid: boolean;
  errors: string[];
}

const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

export function validateUploadedFile(
  file: File | { type: string; name: string; size: number }
): FileValidationResult {
  const errors: string[] = [];

  if (!file) {
    errors.push("No file provided");
    return { valid: false, errors };
  }

  const mimeType = file.type.toLowerCase();
  if (!ACCEPTED_FORMATS.includes(mimeType)) {
    errors.push("Unsupported file format. Only PNG, JPG, JPEG, and WEBP are allowed.");
  }

  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    errors.push("Unsupported file extension. Use .png, .jpg, .jpeg, or .webp.");
  }

  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File exceeds maximum size of 10 MB.`);
  }

  if (file.size === 0) {
    errors.push("File is empty.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateImageMetadata(
  width: number,
  height: number
): FileValidationResult {
  const errors: string[] = [];
  const MIN_DIMENSION = 200;

  if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
    errors.push(
      `Image dimensions (${width}x${height}) are too small. Minimum is ${MIN_DIMENSION}x${MIN_DIMENSION} pixels.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

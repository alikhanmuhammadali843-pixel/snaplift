import { getSupabaseClient } from "@/lib/supabase/client";
import { generateStorageFilename } from "@/lib/utils/filename.util";
import sharp from "sharp";

export interface UploadResult {
  uploadId: string;
  storagePath: string;
  width: number;
  height: number;
  previewUrl: string;
}

export async function processUpload(
  fileBuffer: Buffer,
  originalFilename: string,
  mimeType: string
): Promise<UploadResult> {
  const supabase = getSupabaseClient();
  const storagePath = generateStorageFilename(originalFilename, "uploads");

  const metadata = await sharp(fileBuffer).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("launchshot")
    .upload(storagePath, fileBuffer, {
      contentType: mimeType,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const {
    data: { publicUrl: previewUrl },
  } = supabase.storage.from("launchshot").getPublicUrl(storagePath);

  return {
    uploadId: uploadData?.path ?? storagePath,
    storagePath,
    width,
    height,
    previewUrl,
  };
}

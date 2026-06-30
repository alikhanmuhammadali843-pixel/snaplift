import { NextRequest, NextResponse } from "next/server";
import { validateUploadedFile, validateImageMetadata } from "@/lib/validators/file.validator";
import { processUpload } from "@/lib/services/upload.service";
import { trackUpload as track } from "@/lib/services/admin.service";
import { sanitizeError } from "@/lib/utils/error.util";
import sharp from "sharp";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          message: "No file provided",
          errors: ["Please select a file to upload."],
        },
        { status: 400 }
      );
    }

    const fileValidation = validateUploadedFile({
      type: file.type,
      name: file.name,
      size: file.size,
    });

    if (!fileValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: fileValidation.errors[0],
          errors: fileValidation.errors,
        },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());

    let width = 0;
    let height = 0;
    try {
      const metadata = await sharp(fileBuffer).metadata();
      width = metadata.width ?? 0;
      height = metadata.height ?? 0;

      const dimensionValidation = validateImageMetadata(width, height);
      if (!dimensionValidation.valid) {
        return NextResponse.json(
          {
            success: false,
            message: dimensionValidation.errors[0],
            errors: dimensionValidation.errors,
          },
          { status: 400 }
        );
      }
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid image file",
          errors: ["The uploaded file could not be processed as an image."],
        },
        { status: 400 }
      );
    }

    const result = await processUpload(fileBuffer, file.name, file.type);

    track(result.storagePath, file.name, file.type, fileBuffer.length, result.width, result.height);

    return NextResponse.json(
      {
        success: true,
        message: "Upload successful",
        data: {
          uploadId: result.uploadId,
          storagePath: result.storagePath,
          width: result.width,
          height: result.height,
          previewUrl: result.previewUrl,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Upload failed",
        errors: [sanitizeError(error)],
      },
      { status: 500 }
    );
  }
}

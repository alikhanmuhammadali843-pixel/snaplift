import { NextRequest, NextResponse } from "next/server";
import { extractTextFromImage } from "@/lib/services/ocr.service";
import { trackExtraction as track } from "@/lib/services/admin.service";
import { sanitizeError } from "@/lib/utils/error.util";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.uploadId || typeof body.uploadId !== "string") {
      return NextResponse.json({ success: false, message: "uploadId is required" }, { status: 400 });
    }

    const start = Date.now();
    const result = await extractTextFromImage(body.uploadId);
    const durationMs = Date.now() - start;

    track(body.uploadId, result.confidence, result.text.length, result.text.split("\n").length, durationMs);

    return NextResponse.json({ success: true, text: result.text, confidence: result.confidence });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Text extraction failed", errors: [sanitizeError(error)] }, { status: 500 });
  }
}

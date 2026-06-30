import { NextResponse } from "next/server";
import { trackPdfDownload } from "@/lib/services/admin.service";

export async function POST() {
  try {
    await trackPdfDownload();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to track download" }, { status: 500 });
  }
}

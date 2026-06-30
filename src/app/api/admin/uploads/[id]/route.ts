import { NextRequest, NextResponse } from "next/server";
import { getUpload, deleteUpload } from "@/lib/services/admin.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const upload = await getUpload(id);
    if (!upload) return NextResponse.json({ success: false, message: "Upload not found" }, { status: 404 });
    return NextResponse.json({ success: true, upload });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load upload" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const ok = await deleteUpload(id);
    if (!ok) return NextResponse.json({ success: false, message: "Upload not found or deletion failed" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to delete upload" }, { status: 500 });
  }
}

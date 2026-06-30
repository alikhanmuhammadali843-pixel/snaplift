import { NextRequest, NextResponse } from "next/server";
import { getUploads } from "@/lib/services/admin.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const result = await getUploads(search, page);
    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json({ success: false, data: [], total: 0 }, { status: 500 });
  }
}

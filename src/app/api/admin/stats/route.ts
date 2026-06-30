import { NextResponse } from "next/server";
import { getStats } from "@/lib/services/admin.service";

export async function GET() {
  try {
    const stats = await getStats();
    return NextResponse.json({ success: true, stats });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load stats" }, { status: 500 });
  }
}

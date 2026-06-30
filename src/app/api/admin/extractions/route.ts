import { NextResponse } from "next/server";
import { getExtractions } from "@/lib/services/admin.service";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const confidence = searchParams.get("confidence") ? parseInt(searchParams.get("confidence")!) : undefined;
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;
    const filters = confidence || dateFrom || dateTo ? { confidence, dateFrom, dateTo } : undefined;
    const result = await getExtractions(page, 20, filters);
    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json({ success: false, data: [], total: 0 }, { status: 500 });
  }
}

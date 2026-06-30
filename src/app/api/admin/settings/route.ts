/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/services/admin.service";

export async function GET() {
  try {
    const data = await getSettings();
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!Array.isArray(body) || !body.every((e: any) => typeof e.key === "string" && typeof e.value === "string")) {
      return NextResponse.json({ success: false, error: "Expected array of {key, value}" }, { status: 400 });
    }
    const ok = await updateSettings(body);
    if (!ok) return NextResponse.json({ success: false, error: "Update failed" }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }
}

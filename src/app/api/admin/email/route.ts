import { NextResponse } from "next/server";

export async function GET() {
  try {
    return NextResponse.json({ success: true, email: process.env.ADMIN_EMAIL || "alikhanmuhammadali843@gmail.com" });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to get email" }, { status: 500 });
  }
}

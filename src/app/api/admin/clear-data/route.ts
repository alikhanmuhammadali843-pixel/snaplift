import { clearAllData } from "@/lib/services/admin.service";

export async function POST() {
  try {
    const ok = await clearAllData();
    return Response.json({ success: ok });
  } catch {
    return Response.json({ success: false }, { status: 500 });
  }
}

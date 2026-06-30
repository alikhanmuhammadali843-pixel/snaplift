import { getPublicSettings } from "@/lib/services/admin.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSettings();
  return Response.json({ success: true, data: settings });
}

import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: ReturnType<typeof createClient> | null = null;

export function getSupabaseClient() {
  if (client) return client;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      "Server configuration error."
    );
  }

  client = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: { transport: WebSocket as unknown as import("@supabase/realtime-js").WebSocketLikeConstructor },
  });

  return client;
}

import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Service-role client. Server only: never import this from client components. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

/** Fire a Realtime broadcast over REST (no socket needed in a serverless function). */
export async function broadcast(slug: string, event: string, payload: unknown) {
  const supabase = db();
  const channel = supabase.channel(`client:${slug}`);
  try {
    const res = await channel.httpSend(event, payload);
    if (!res.success) console.error("broadcast failed", slug, res.status, res.error);
  } catch (err) {
    console.error("broadcast error", slug, err);
  } finally {
    await supabase.removeChannel(channel);
  }
}

/** Pull our error code (e.g. "invalid_name") out of a PostgREST error. */
export function rpcErrorCode(err: { message?: string; code?: string } | null) {
  return err?.message?.trim() || "unknown";
}

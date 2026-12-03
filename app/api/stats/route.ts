import { db, rpcErrorCode } from "@/lib/supabase/server";
import { error, json } from "@/lib/api";

/** GET /api/stats → per-client counts for the Nova dashboard. */
export async function GET() {
  const { data, error: err } = await db().rpc("overview_stats");
  if (err) return error(rpcErrorCode(err), 500);
  return json({ clients: data });
}

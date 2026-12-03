import type { NextRequest } from "next/server";
import { db, rpcErrorCode } from "@/lib/supabase/server";
import { error, json } from "@/lib/api";
import { isClientSlug } from "@/lib/clients";

/** GET /api/hr/[client] → header stats, leaderboard, recent activity and the employee list. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ client: string }> }) {
  const { client } = await params;
  if (!isClientSlug(client)) return error("unknown_client", 404);

  const supabase = db();
  const [stats, employees] = await Promise.all([
    supabase.rpc("client_stats", { p_slug: client }),
    supabase.rpc("hr_employees", { p_slug: client }),
  ]);
  if (stats.error || employees.error) return error(rpcErrorCode(stats.error ?? employees.error), 500);
  return json({ stats: stats.data, employees: employees.data });
}

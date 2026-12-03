import type { NextRequest } from "next/server";
import { broadcast, db, rpcErrorCode } from "@/lib/supabase/server";
import { error, json } from "@/lib/api";
import { CLIENTS, isClientSlug } from "@/lib/clients";

/** POST /api/hr/[client]/reset → restore the seeded demo state (all clients). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ client: string }> }) {
  const { client } = await params;
  if (!isClientSlug(client)) return error("unknown_client", 404);

  const { error: err } = await db().rpc("reset_demo");
  if (err) return error(rpcErrorCode(err), 500);

  await Promise.all(CLIENTS.map((c) => broadcast(c.slug, "reset", {})));
  return json({ ok: true });
}

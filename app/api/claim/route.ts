import type { NextRequest } from "next/server";
import { db, rpcErrorCode } from "@/lib/supabase/server";
import { error, json, readToken, setTokenCookie } from "@/lib/api";
import { isClientSlug } from "@/lib/clients";

/**
 * POST /api/claim { client, release?, token? }
 * Atomically hands this visitor an unclaimed employee. With release=true the
 * visitor's current (unverified) claim goes back to the pool first.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const slug = body?.client;
  if (!isClientSlug(slug)) return error("unknown_client", 404);

  const supabase = db();

  if (body.release) {
    const current = readToken(req, slug, body.token);
    if (current) await supabase.rpc("release_claim", { p_token: current });
  }

  const { data, error: err } = await supabase.rpc("claim_employee", { p_slug: slug });
  if (err || !data) return error(rpcErrorCode(err), 500);

  const { token, ...employee } = data as { token: string } & Record<string, unknown>;
  const res = json({ token, employee });
  setTokenCookie(res, slug, token);
  return res;
}

import type { NextRequest } from "next/server";
import { db, rpcErrorCode } from "@/lib/supabase/server";
import { clearTokenCookie, error, json, readToken, setTokenCookie } from "@/lib/api";
import { isClientSlug } from "@/lib/clients";

/** GET /api/me?client=plum (token in x-claim-token header or cookie) → the visitor's own employee, or null. */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("client");
  if (!isClientSlug(slug)) return error("unknown_client", 404);

  // No token yet is a normal first visit, not an error: the client then claims.
  const token = readToken(req, slug);
  if (!token) return json({ token: null, employee: null });

  const { data, error: err } = await db().rpc("get_employee", { p_token: token });
  if (err) return error(rpcErrorCode(err), 500);

  // Unknown token, a released claim, or a different client's token.
  if (!data || (data as { company?: { slug?: string } }).company?.slug !== slug) {
    const res = json({ token: null, employee: null });
    clearTokenCookie(res, slug);
    return res;
  }

  const res = json({ token, employee: data });
  setTokenCookie(res, slug, token);
  return res;
}

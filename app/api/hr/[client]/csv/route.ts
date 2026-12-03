import type { NextRequest } from "next/server";
import { db, rpcErrorCode } from "@/lib/supabase/server";
import { error } from "@/lib/api";
import { isClientSlug } from "@/lib/clients";
import { toCsv } from "@/lib/csv";

const HEADERS = [
  "emp_code",
  "client",
  "team",
  "person_type",
  "relation",
  "first_name",
  "last_name",
  "dob",
  "gender",
  "status",
  "verified_at",
  "is_new",
  "changed_fields",
];

/** GET /api/hr/[client]/csv → clean census file: every employee + dependent, current values. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ client: string }> }) {
  const { client } = await params;
  if (!isClientSlug(client)) return error("unknown_client", 404);

  const { data, error: err } = await db().rpc("hr_export", { p_slug: client });
  if (err) return error(rpcErrorCode(err), 500);

  const csv = toCsv(HEADERS, data as Record<string, unknown>[]);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${client}-census-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

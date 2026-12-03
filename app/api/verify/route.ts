import type { NextRequest } from "next/server";
import { broadcast, db, rpcErrorCode } from "@/lib/supabase/server";
import { error, json, readToken } from "@/lib/api";
import { isClientSlug } from "@/lib/clients";
import { describeAction } from "@/lib/format";
import { cleanName, hasErrors, personErrors } from "@/lib/validation";
import type { BroadcastPayload, PersonValues, Relation, VerifyResult } from "@/lib/types";

const RELATIONS: Relation[] = ["spouse", "child", "parent"];

function person(v: unknown): PersonValues | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if ([o.first_name, o.last_name, o.dob, o.gender].some((x) => typeof x !== "string")) return null;
  return {
    first_name: cleanName(o.first_name as string),
    last_name: cleanName(o.last_name as string),
    dob: o.dob as string,
    gender: o.gender as PersonValues["gender"],
  };
}

/**
 * POST /api/verify { client, token?, changes: { self, dependents[], added[] } }
 * Validates, saves edits + one corrections row per changed field (in one DB
 * transaction), marks the employee verified, then broadcasts to dashboards.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const slug = body?.client;
  if (!isClientSlug(slug)) return error("unknown_client", 404);
  const token = readToken(req, slug, body?.token);
  if (!token) return error("not_found", 404);

  const c = body?.changes ?? {};
  const self = person(c.self);
  if (!self || hasErrors(personErrors(self, "self"))) return error("invalid_self");

  const dependents: (PersonValues & { id: number })[] = [];
  for (const d of Array.isArray(c.dependents) ? c.dependents : []) {
    const p = person(d);
    if (!p || !Number.isInteger(d.id)) return error("invalid_dependent");
    if (hasErrors({ ...personErrors(p, "parent"), dob: null })) return error("invalid_name");
    dependents.push({ id: d.id, ...p });
  }

  const added: (PersonValues & { relation: Relation })[] = [];
  for (const d of Array.isArray(c.added) ? c.added : []) {
    const p = person(d);
    if (!p || !RELATIONS.includes(d.relation)) return error("invalid_relation");
    if (hasErrors(personErrors(p, d.relation))) return error("invalid_added");
    added.push({ relation: d.relation, ...p });
  }
  if (added.length > 6) return error("too_many");

  const { data, error: err } = await db().rpc("verify_employee", {
    p_token: token,
    p_changes: { self, dependents, added },
  });
  if (err) {
    const code = rpcErrorCode(err);
    return error(code, code === "not_found" ? 404 : 400);
  }

  const result = data as VerifyResult;
  if (!result.already) {
    const payload: BroadcastPayload = {
      first_name: result.employee.first_name,
      team: result.employee.team.name,
      action: describeAction(result.fixed, result.added),
      counts: result.counts,
    };
    await broadcast(slug, "verified", payload);
  }

  return json({
    employee: result.employee,
    fixed: result.fixed,
    added: result.added,
    already: result.already,
  });
}

import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { cookieName } from "./clients";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** Token from the explicit value (localStorage copy) or the httpOnly cookie. */
export function readToken(req: NextRequest, slug: string, explicit?: unknown): string | null {
  if (isUuid(explicit)) return explicit;
  const header = req.headers.get("x-claim-token");
  if (isUuid(header)) return header;
  const cookie = req.cookies.get(cookieName(slug))?.value;
  return isUuid(cookie) ? cookie : null;
}

export function setTokenCookie(res: NextResponse, slug: string, token: string) {
  res.cookies.set(cookieName(slug), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearTokenCookie(res: NextResponse, slug: string) {
  res.cookies.set(cookieName(slug), "", { path: "/", maxAge: 0 });
}

export function json(data: unknown, init?: number | ResponseInit) {
  const res = NextResponse.json(data, typeof init === "number" ? { status: init } : init);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export function error(code: string, status = 400) {
  return json({ error: code }, status);
}

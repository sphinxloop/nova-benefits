"use client";

import { tokenKey } from "@/lib/clients";
import type { Employee } from "@/lib/types";

export interface Session {
  token: string;
  employee: Employee;
}

function readLocal(slug: string) {
  try {
    return localStorage.getItem(tokenKey(slug));
  } catch {
    return null;
  }
}

export function saveLocal(slug: string, token: string) {
  try {
    localStorage.setItem(tokenKey(slug), token);
  } catch {
    /* private mode */
  }
}

export function clearLocal(slug: string) {
  try {
    localStorage.removeItem(tokenKey(slug));
  } catch {
    /* ignore */
  }
}

async function claim(slug: string, release: boolean): Promise<Session> {
  const res = await fetch("/api/claim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client: slug, release, token: readLocal(slug) }),
  });
  if (!res.ok) throw new Error("claim_failed");
  const s = (await res.json()) as Session;
  saveLocal(slug, s.token);
  return s;
}

// One in-flight request per client, so double-mounted effects never claim twice.
const inflight = new Map<string, Promise<Session>>();

/** Restore this browser's employee (same one on refresh) or claim a new one. */
export function loadSession(slug: string): Promise<Session> {
  const existing = inflight.get(slug);
  if (existing) return existing;
  const p = (async () => {
    const local = readLocal(slug);
    const res = await fetch(`/api/me?client=${encodeURIComponent(slug)}`, {
      headers: local ? { "x-claim-token": local } : {},
      cache: "no-store",
    });
    if (!res.ok) throw new Error("me_failed");
    const s = (await res.json()) as Session | { token: null; employee: null };
    if (s.token && s.employee) {
      saveLocal(slug, s.token);
      return s as Session;
    }
    clearLocal(slug);
    return claim(slug, false);
  })().finally(() => inflight.delete(slug));
  inflight.set(slug, p);
  return p;
}

/** "Not you?": give the current (unverified) employee back and claim another. */
export function switchEmployee(slug: string) {
  return claim(slug, true);
}

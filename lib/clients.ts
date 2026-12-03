export const CLIENTS = [
  { slug: "plum", name: "Plum" },
  { slug: "loop-health", name: "Loop Health" },
  { slug: "pazcare", name: "Pazcare" },
] as const;

export type ClientSlug = (typeof CLIENTS)[number]["slug"];

export function getClient(slug: string) {
  return CLIENTS.find((c) => c.slug === slug) ?? null;
}

export function isClientSlug(slug: unknown): slug is ClientSlug {
  return typeof slug === "string" && CLIENTS.some((c) => c.slug === slug);
}

/** Cashless cover starts 1 Apr 2027, 00:00 IST. */
export const COVER_START = new Date("2027-04-01T00:00:00+05:30");
export const COVER_START_LABEL = "1 Apr 2027";

export function daysLeft(now: Date = new Date()) {
  return Math.max(0, Math.ceil((COVER_START.getTime() - now.getTime()) / 86_400_000));
}

export const tokenKey = (slug: string) => `nova:token:${slug}`;
export const cookieName = (slug: string) => `nova_${slug.replace(/[^a-z]/g, "_")}`;

import type { Gender, Relation } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "1995-10-24" → "24 Oct 1995" (no timezone shifts). */
export function formatDob(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function ageFrom(iso: string, now = new Date()) {
  const [y, m, d] = iso.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

export const GENDER_LABEL: Record<Gender, string> = { female: "Female", male: "Male", other: "Other" };

export const RELATION_LABEL: Record<Relation | "self", string> = {
  self: "You",
  spouse: "Spouse",
  child: "Child",
  parent: "Parent",
};

export const FIELD_LABEL: Record<string, string> = {
  first_name: "First name",
  last_name: "Surname",
  dob: "Date of birth",
  gender: "Gender",
  dependent_added: "Added family member",
};

export function formatValue(field: string, v: string | null) {
  if (v == null) return "—";
  if (field === "dob") return formatDob(v);
  if (field === "gender") return GENDER_LABEL[v as Gender] ?? v;
  return v;
}

export function pct(verified: number, total: number) {
  return total > 0 ? Math.round((verified / total) * 100) : 0;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Feed wording shared by the live broadcast and the initial history. */
export function describeAction(fixed: number, added: number) {
  const parts = ["verified"];
  if (fixed > 0) parts.push(`fixed ${plural(fixed, "detail")}`);
  if (added > 0) parts.push(`added ${plural(added, "dependent")}`);
  return parts.join(" · ");
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function ordinal(n: number) {
  return `#${n}`;
}

export function initials(first: string, last?: string) {
  return `${first.charAt(0)}${last?.charAt(0) ?? ""}`.toUpperCase();
}

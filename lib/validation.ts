import type { Gender, PersonValues, Relation } from "./types";

/** Letters, plus single spaces, apostrophes and hyphens between them (e.g. D'Souza). */
const NAME_RE = /^[A-Za-z][A-Za-z' -]{0,39}$/;

export function cleanName(v: string) {
  return v.replace(/\s+/g, " ").trim();
}

export function nameError(v: string): string | null {
  const s = cleanName(v);
  if (!s) return "Please enter a name.";
  if (!NAME_RE.test(s)) return "Use letters only (spaces, ' and - are fine).";
  return null;
}

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function yearsAgoISO(years: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function maxDob() {
  return todayISO();
}

export function dobError(dob: string, relation: Relation | "self"): string | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob))) {
    return "Please pick a date of birth.";
  }
  if (dob > todayISO()) return "Date of birth can't be in the future.";
  if (dob < "1920-01-01") return "Please check the year.";
  if (relation === "child" && dob <= yearsAgoISO(26)) return "Children are covered until they turn 26.";
  if ((relation === "self" || relation === "spouse") && dob > yearsAgoISO(18)) {
    return relation === "self" ? "You must be 18 or older." : "A spouse must be 18 or older.";
  }
  return null;
}

export function genderError(g: string): string | null {
  return g === "female" || g === "male" || g === "other" ? null : "Please choose one.";
}

export function personErrors(p: PersonValues, relation: Relation | "self") {
  return {
    first_name: nameError(p.first_name),
    last_name: nameError(p.last_name),
    dob: dobError(p.dob, relation),
    gender: genderError(p.gender as Gender),
  };
}

export function hasErrors(e: Record<string, string | null>) {
  return Object.values(e).some(Boolean);
}

/** Human messages for error codes raised by the database functions. */
export const SERVER_ERRORS: Record<string, string> = {
  invalid_name: "Names can only use letters (spaces, ' and - are fine).",
  invalid_gender: "Please choose a gender.",
  dob_in_future: "A date of birth can't be in the future.",
  dob_too_old: "Please check the year of birth.",
  child_too_old: "Children are covered until they turn 26.",
  must_be_adult: "You and your spouse must be 18 or older.",
  one_spouse_only: "Only one spouse can be covered.",
  max_two_parents: "Up to two parents can be covered.",
  invalid_relation: "Please choose spouse, child or parent.",
  invalid_dependent: "Something went wrong with a family member. Please refresh.",
  not_found: "Your session expired. Refresh to start again.",
  unknown_client: "This link isn't valid.",
  invalid_self: "Please check your name, date of birth and gender.",
  invalid_added: "Please check the details of the family member you added.",
  too_many: "That's a lot of family members. Please add up to 6 at a time.",
};

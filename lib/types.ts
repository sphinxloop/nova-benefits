export type Gender = "female" | "male" | "other";
export type Relation = "spouse" | "child" | "parent";
export type Status = "pending" | "claimed" | "verified";

export interface Dependent {
  id: number;
  relation: Relation;
  first_name: string;
  last_name: string;
  dob: string; // YYYY-MM-DD
  gender: Gender;
  is_new: boolean;
}

export interface TeamCount {
  name: string;
  verified: number;
  total: number;
}

export interface Employee {
  emp_code: string;
  first_name: string;
  last_name: string;
  dob: string;
  gender: Gender;
  status: Status;
  verified_at: string | null;
  company: { slug: string; name: string };
  team: TeamCount;
  rank: number | null;
  dependents: Dependent[];
}

export interface ByType {
  dob: number;
  name: number;
  gender: number;
  dependent: number;
}

export interface CompanyCounts {
  slug: string;
  name: string;
  total: number;
  verified: number;
  fixed: number;
  by_type: ByType;
  teams: TeamCount[];
}

export interface ActivityItem {
  first_name: string;
  team: string;
  at: string;
  fixed: number;
  added: number;
}

export interface ClientStats extends CompanyCounts {
  recent: ActivityItem[];
}

export interface HrChange {
  who: "self" | Relation;
  who_name: string;
  field: string;
  old: string | null;
  new: string | null;
}

export interface HrEmployee {
  id: number;
  emp_code: string;
  first_name: string;
  last_name: string;
  team: string;
  status: Status;
  verified_at: string | null;
  is_seeded: boolean;
  changes: HrChange[];
}

/** What a verify broadcast carries: first name + team only, never other details. */
export interface BroadcastPayload {
  first_name: string;
  team: string;
  action: string;
  counts: CompanyCounts;
}

export interface PersonValues {
  first_name: string;
  last_name: string;
  dob: string;
  gender: Gender;
}

export interface NewDependent extends PersonValues {
  relation: Relation;
}

export interface VerifyChanges {
  self: PersonValues;
  dependents: (PersonValues & { id: number })[];
  added: NewDependent[];
}

export interface VerifyResult {
  employee: Employee;
  fixed: number;
  added: number;
  already: boolean;
  counts: CompanyCounts;
}

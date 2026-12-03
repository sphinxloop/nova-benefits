"use client";

import { AnimatePresence, m } from "framer-motion";
import { ArrowRight, ChevronLeft, Plus, X } from "lucide-react";
import { useState } from "react";
import { ageFrom, formatDob, GENDER_LABEL, initials, plural, RELATION_LABEL } from "@/lib/format";
import type { Gender, NewDependent, PersonValues, Relation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Pressable, haptic } from "@/components/kit";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { DobEditor, FieldRow, GenderPicker, NameEditor, type FieldStatus } from "./field-row";
import { StickyCta } from "./shell";

// Loaded on demand: keeps the dialog library out of the first page load.
const AddDependentSheet = dynamic(() => import("./add-dependent-sheet").then((m) => m.AddDependentSheet), {
  ssr: false,
});

export type FieldKey = "name" | "dob" | "gender";

export interface PersonDraft {
  key: string;
  relation: Relation | "self";
  depId?: number;
  original: PersonValues;
  values: PersonValues;
  status: Record<FieldKey, FieldStatus>;
}

export type AddedDraft = NewDependent & { localId: string };

const RELATION_TITLE: Record<Relation | "self", string> = {
  self: "Your details",
  spouse: "Your spouse",
  child: "Your child",
  parent: "Your parent",
};

export function countFixes(people: PersonDraft[]) {
  return people.reduce(
    (n, p) =>
      n +
      (p.values.first_name !== p.original.first_name ? 1 : 0) +
      (p.values.last_name !== p.original.last_name ? 1 : 0) +
      (p.values.dob !== p.original.dob ? 1 : 0) +
      (p.values.gender !== p.original.gender ? 1 : 0),
    0,
  );
}

function Avatar({ first, last, tone = "brand" }: { first: string; last: string; tone?: "brand" | "muted" }) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold",
        tone === "brand" ? "bg-brand text-white" : "bg-brand-soft text-brand-ink",
      )}
      aria-hidden
    >
      {initials(first, last)}
    </span>
  );
}

export function PersonCard({
  person,
  index,
  total,
  onUpdate,
}: {
  person: PersonDraft;
  index: number;
  total: number;
  onUpdate: (p: PersonDraft) => void;
}) {
  const { values: v, original: o, status } = person;

  const set = (field: FieldKey, next: Partial<PersonValues>) => {
    const values = { ...v, ...next };
    const changed =
      field === "name"
        ? values.first_name !== o.first_name || values.last_name !== o.last_name
        : field === "dob"
          ? values.dob !== o.dob
          : values.gender !== o.gender;
    onUpdate({ ...person, values, status: { ...status, [field]: changed ? "fixed" : "ok" } });
  };
  const confirm = (field: FieldKey) => onUpdate({ ...person, status: { ...status, [field]: "ok" } });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar first={v.first_name} last={v.last_name} />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Person {index + 1} of {total}
          </p>
          <h2 className="text-xl font-bold leading-tight">{RELATION_TITLE[person.relation]}</h2>
        </div>
      </div>
      <p className="text-[15px] text-muted-foreground">
        {person.relation === "self"
          ? "Match these with your Aadhaar or PAN card. Even small differences can hold up a cashless claim."
          : `This is exactly how ${v.first_name} will appear at the hospital desk.`}
      </p>

      <FieldRow
        label="Full name"
        display={`${v.first_name} ${v.last_name}`}
        oldDisplay={`${o.first_name} ${o.last_name}`}
        status={status.name}
        onConfirm={() => confirm("name")}
        editor={(close) => (
          <NameEditor
            first={v.first_name}
            last={v.last_name}
            onCancel={close}
            onSave={(first_name, last_name) => {
              set("name", { first_name, last_name });
              close();
            }}
          />
        )}
      />
      <FieldRow
        label="Date of birth"
        display={
          <>
            {formatDob(v.dob)}{" "}
            <span className="text-base font-medium text-muted-foreground">· {ageFrom(v.dob)} yrs</span>
          </>
        }
        oldDisplay={formatDob(o.dob)}
        status={status.dob}
        onConfirm={() => confirm("dob")}
        editor={(close) => (
          <DobEditor
            dob={v.dob}
            relation={person.relation}
            onCancel={close}
            onSave={(dob) => {
              set("dob", { dob });
              close();
            }}
          />
        )}
      />
      <FieldRow
        label="Gender"
        display={GENDER_LABEL[v.gender]}
        oldDisplay={GENDER_LABEL[o.gender]}
        status={status.gender}
        onConfirm={() => confirm("gender")}
        editor={(close) => (
          <div className="space-y-2">
            <GenderPicker
              label="Choose the correct gender"
              value={v.gender}
              onChange={(gender: Gender) => {
                set("gender", { gender });
                close();
              }}
            />
            <Pressable variant="ghost" size="sm" className="w-full" onClick={close}>
              Cancel
            </Pressable>
          </div>
        )}
      />
    </div>
  );
}

export function FamilyScreen({
  people,
  added,
  onAdd,
  onRemove,
}: {
  people: PersonDraft[];
  added: AddedDraft[];
  onAdd: (d: NewDependent) => void;
  onRemove: (localId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const self = people[0];
  const spouseCount = [...people, ...added].filter((p) => p.relation === "spouse").length;
  const parentCount = [...people, ...added].filter((p) => p.relation === "parent").length;
  const fixes = countFixes(people);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last step</p>
        <h2 className="text-xl font-bold leading-tight">Is anyone missing?</h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          Your spouse, children under 26 and parents can be covered. Add anyone who isn&apos;t listed.
        </p>
      </div>

      {fixes > 0 && (
        <p className="rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm font-medium text-brand-ink">
          Nice catch: you fixed {plural(fixes, "detail")} so far.
        </p>
      )}

      <ul className="space-y-2" aria-label="People on your cover">
        {people.map((p) => (
          <li key={p.key} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3">
            <Avatar first={p.values.first_name} last={p.values.last_name} tone="muted" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {p.values.first_name} {p.values.last_name}
              </p>
              <p className="text-sm text-muted-foreground">
                {RELATION_LABEL[p.relation]} · {ageFrom(p.values.dob)} yrs
              </p>
            </div>
          </li>
        ))}
        <AnimatePresence initial={false}>
          {added.map((d) => (
            <m.li
              key={d.localId}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -24 }}
              className="flex items-center gap-3 rounded-2xl border border-[oklch(0.85_0.06_272)] bg-brand-soft/60 p-3"
            >
              <Avatar first={d.first_name} last={d.last_name} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate font-semibold">
                  {d.first_name} {d.last_name}
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    New
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {RELATION_LABEL[d.relation]} · {ageFrom(d.dob)} yrs
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  haptic();
                  onRemove(d.localId);
                }}
                className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-black/5"
                aria-label={`Remove ${d.first_name}`}
              >
                <X className="size-5" aria-hidden />
              </button>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>

      <m.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          haptic();
          setOpen(true);
        }}
        className="flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[oklch(0.8_0.08_272)] bg-white text-base font-semibold text-brand-ink transition-colors hover:bg-brand-soft/50"
      >
        <Plus className="size-5" aria-hidden /> Add a dependent
      </m.button>

      {open && (
      <AddDependentSheet
        open={open}
        onOpenChange={setOpen}
        defaultLastName={self.values.last_name}
        spouseCount={spouseCount}
        parentCount={parentCount}
        onAdd={(d) => {
          onAdd(d);
          toast.success(`${d.first_name} added to your cover`);
        }}
      />
      )}
    </div>
  );
}

export function CheckHeader({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic();
        onBack();
      }}
      className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground hover:bg-black/[0.03]"
    >
      <ChevronLeft className="size-4" aria-hidden /> {label}
    </button>
  );
}

export function CheckCta({
  person,
  nextLabel,
  onNext,
}: {
  person: PersonDraft;
  nextLabel: string;
  onNext: () => void;
}) {
  const done = Object.values(person.status).filter((s) => s !== "unchecked").length;
  const ready = done === 3;
  return (
    <StickyCta>
      <Pressable size="lg" className="w-full" disabled={!ready} onClick={onNext}>
        {ready ? (
          <>
            {nextLabel} <ArrowRight className="size-5" aria-hidden />
          </>
        ) : (
          `Check all 3 details · ${done} of 3 done`
        )}
      </Pressable>
    </StickyCta>
  );
}

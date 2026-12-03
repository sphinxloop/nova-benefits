"use client";

import { Baby, Heart, UserRound } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { cleanName, hasErrors, personErrors } from "@/lib/validation";
import type { Gender, NewDependent, Relation } from "@/lib/types";
import { Pressable, haptic } from "@/components/kit";
import { DateField, GenderPicker, TextField } from "./field-row";

const RELATIONS: { value: Relation; label: string; hint: string; Icon: typeof Heart }[] = [
  { value: "spouse", label: "Spouse", hint: "Husband or wife", Icon: Heart },
  { value: "child", label: "Child", hint: "Under 26", Icon: Baby },
  { value: "parent", label: "Parent", hint: "Mother or father", Icon: UserRound },
];

export function AddDependentSheet({
  open,
  onOpenChange,
  defaultLastName,
  spouseCount,
  parentCount,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLastName: string;
  spouseCount: number;
  parentCount: number;
  onAdd: (d: NewDependent) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] w-full max-w-[440px] gap-0 overflow-y-auto rounded-t-[1.75rem] border-0 bg-white"
      >
        {open && (
          <AddForm
            defaultLastName={defaultLastName}
            spouseFull={spouseCount >= 1}
            parentsFull={parentCount >= 2}
            onAdd={(d) => {
              onAdd(d);
              onOpenChange(false);
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function AddForm({
  defaultLastName,
  spouseFull,
  parentsFull,
  onAdd,
}: {
  defaultLastName: string;
  spouseFull: boolean;
  parentsFull: boolean;
  onAdd: (d: NewDependent) => void;
}) {
  const [relation, setRelation] = useState<Relation | null>(null);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState(defaultLastName);
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [tried, setTried] = useState(false);

  const values = { first_name: first, last_name: last, dob, gender: (gender ?? "") as Gender };
  const errs = personErrors(values, relation ?? "child");
  const show = (k: keyof typeof errs) => (tried ? errs[k] : null);

  return (
    <>
      <SheetHeader className="px-5 pt-5 pb-2">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" aria-hidden />
        <SheetTitle className="text-xl font-bold">Add a family member</SheetTitle>
        <SheetDescription>They&apos;ll be covered for cashless treatment from 1 Apr.</SheetDescription>
      </SheetHeader>

      <form
        noValidate
        className="space-y-5 px-5 pb-safe"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!relation || hasErrors(errs)) {
            haptic();
            return;
          }
          onAdd({
            relation,
            first_name: cleanName(first),
            last_name: cleanName(last),
            dob,
            gender: gender!,
          });
        }}
      >
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Who are you adding?</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Relation">
            {RELATIONS.map(({ value, label, hint, Icon }) => {
              const full = (value === "spouse" && spouseFull) || (value === "parent" && parentsFull);
              const selected = relation === value;
              return (
                <Pressable
                  key={value}
                  role="radio"
                  aria-checked={selected}
                  disabled={full}
                  variant={selected ? "primary" : "outline"}
                  className="h-auto flex-col gap-1 py-3"
                  onClick={() => setRelation(value)}
                >
                  <Icon className="size-5" aria-hidden />
                  <span>{label}</span>
                  <span className={cn("text-[11px] font-medium", selected ? "text-white/85" : "text-muted-foreground")}>
                    {full ? (value === "spouse" ? "Already added" : "Max 2") : hint}
                  </span>
                </Pressable>
              );
            })}
          </div>
          {tried && !relation && <p className="mt-1.5 text-sm font-medium text-destructive">Please choose one.</p>}
        </fieldset>

        <TextField label="First name" value={first} onChange={setFirst} error={show("first_name")} />
        <TextField label="Surname" value={last} onChange={setLast} error={show("last_name")} />
        <DateField label="Date of birth" value={dob} onChange={setDob} error={show("dob")} />
        <div>
          <GenderPicker value={gender} onChange={setGender} />
          {show("gender") && <p className="mt-1.5 text-sm font-medium text-destructive">{show("gender")}</p>}
        </div>

        <Pressable type="submit" size="lg" className="w-full">
          Add to my cover
        </Pressable>
      </form>
    </>
  );
}

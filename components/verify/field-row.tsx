"use client";

import { AnimatePresence, m } from "framer-motion";
import { Check, PencilLine } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { dobError, maxDob, nameError, cleanName } from "@/lib/validation";
import { GENDER_LABEL } from "@/lib/format";
import type { Gender, Relation } from "@/lib/types";
import { AnimatedCheck, Pressable, haptic } from "@/components/kit";

export type FieldStatus = "unchecked" | "ok" | "fixed";

export function FieldRow({
  label,
  display,
  oldDisplay,
  status,
  onConfirm,
  editor,
}: {
  label: string;
  display: React.ReactNode;
  oldDisplay?: React.ReactNode;
  status: FieldStatus;
  onConfirm: () => void;
  editor: (close: () => void) => React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const close = () => setEditing(false);

  return (
    <m.div
      layout="position"
      className={cn(
        "rounded-2xl border p-4 transition-colors duration-300",
        status === "unchecked" && "border-border bg-white",
        status === "ok" && "border-[oklch(0.85_0.06_155)] bg-success-soft/60",
        status === "fixed" && "border-[oklch(0.85_0.06_272)] bg-brand-soft/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-1 break-words text-lg font-semibold leading-snug">{display}</p>
          {status === "fixed" && oldDisplay && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Was <s className="decoration-muted-foreground/60">{oldDisplay}</s>
            </p>
          )}
        </div>
        <AnimatePresence initial={false}>
          {status !== "unchecked" && !editing && (
            <m.span
              key={status}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full text-white",
                status === "ok" ? "bg-success" : "bg-brand",
              )}
              aria-label={status === "ok" ? "Confirmed" : "Updated"}
              role="img"
            >
              <AnimatedCheck className="size-5" delay={0.05} />
            </m.span>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false} mode="popLayout">
        {editing ? (
          <m.div
            key="edit"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3">{editor(close)}</div>
          </m.div>
        ) : status === "unchecked" ? (
          <m.div key="actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 grid grid-cols-2 gap-2">
            <Pressable variant="success" size="sm" onClick={onConfirm}>
              <Check className="size-4" aria-hidden /> Looks right
            </Pressable>
            <Pressable variant="outline" size="sm" onClick={() => setEditing(true)}>
              <PencilLine className="size-4" aria-hidden /> Fix it
            </Pressable>
          </m.div>
        ) : (
          <m.div key="change" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button
              type="button"
              onClick={() => {
                haptic();
                setEditing(true);
              }}
              className="-ml-1 mt-1 min-h-11 px-1 text-sm font-medium text-brand-ink underline underline-offset-4"
            >
              Change {label.toLowerCase()}
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </m.div>
  );
}

const inputCls =
  "h-12 w-full rounded-xl border border-input bg-white px-3.5 text-base outline-none transition-shadow focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15";

export function TextField({
  label,
  value,
  onChange,
  error,
  autoFocus,
  autoComplete = "off",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  autoFocus?: boolean;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className={inputCls}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        autoCapitalize="words"
        autoComplete={autoComplete}
        spellCheck={false}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        maxLength={40}
      />
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="date"
        className={inputCls}
        value={value}
        min="1920-01-01"
        max={maxDob()}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
      />
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function GenderPicker({
  value,
  onChange,
  label = "Gender",
}: {
  value: Gender | null;
  onChange: (g: Gender) => void;
  label?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={label}>
        {(["female", "male", "other"] as Gender[]).map((g) => (
          <Pressable
            key={g}
            role="radio"
            aria-checked={value === g}
            variant={value === g ? "primary" : "outline"}
            size="sm"
            onClick={() => onChange(g)}
          >
            {GENDER_LABEL[g]}
          </Pressable>
        ))}
      </div>
    </fieldset>
  );
}

function EditorActions({ onCancel, saveLabel = "Save" }: { onCancel: () => void; saveLabel?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2 pt-1">
      <Pressable variant="ghost" size="sm" onClick={onCancel}>
        Cancel
      </Pressable>
      <Pressable type="submit" size="sm">
        {saveLabel}
      </Pressable>
    </div>
  );
}

export function NameEditor({
  first,
  last,
  onSave,
  onCancel,
}: {
  first: string;
  last: string;
  onSave: (first: string, last: string) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState(first);
  const [l, setL] = useState(last);
  const [tried, setTried] = useState(false);
  const fe = tried ? nameError(f) : null;
  const le = tried ? nameError(l) : null;
  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (nameError(f) || nameError(l)) return;
        onSave(cleanName(f), cleanName(l));
      }}
    >
      <TextField label="First name" value={f} onChange={setF} error={fe} autoFocus />
      <TextField label="Surname" value={l} onChange={setL} error={le} />
      <EditorActions onCancel={onCancel} />
    </form>
  );
}

export function DobEditor({
  dob,
  relation,
  onSave,
  onCancel,
}: {
  dob: string;
  relation: Relation | "self";
  onSave: (dob: string) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(dob);
  const [tried, setTried] = useState(false);
  const err = tried ? dobError(v, relation) : null;
  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (dobError(v, relation)) return;
        onSave(v);
      }}
    >
      <DateField label="Correct date of birth" value={v} onChange={setV} error={err} />
      <EditorActions onCancel={onCancel} />
    </form>
  );
}

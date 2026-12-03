"use client";

import { AnimatePresence, m } from "framer-motion";
import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pressable } from "@/components/kit";
import { RELATION_LABEL } from "@/lib/format";
import { SERVER_ERRORS } from "@/lib/validation";
import type { Employee, NewDependent, VerifyChanges } from "@/lib/types";
import { CheckCta, CheckHeader, FamilyScreen, PersonCard, type AddedDraft, type PersonDraft } from "./check-screen";
import { DoneScreen, type DoneResult } from "./done-screen";
import { HookScreen } from "./hook-screen";
import { loadSession, switchEmployee, type Session } from "./session";
import { PhoneShell, StepProgress, StickyCta, screenMotion } from "./shell";

type Phase = "loading" | "error" | "hook" | "check" | "done";

function buildPeople(e: Employee): PersonDraft[] {
  const unchecked = { name: "unchecked", dob: "unchecked", gender: "unchecked" } as const;
  const self = { first_name: e.first_name, last_name: e.last_name, dob: e.dob, gender: e.gender };
  return [
    { key: "self", relation: "self", original: self, values: self, status: { ...unchecked } },
    ...e.dependents.map((d) => {
      const v = { first_name: d.first_name, last_name: d.last_name, dob: d.dob, gender: d.gender };
      return { key: `dep-${d.id}`, relation: d.relation, depId: d.id, original: v, values: v, status: { ...unchecked } };
    }),
  ];
}

export function VerifyFlow({ slug, clientName }: { slug: string; clientName: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [people, setPeople] = useState<PersonDraft[]>([]);
  const [added, setAdded] = useState<AddedDraft[]>([]);
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [result, setResult] = useState<DoneResult | null>(null);

  const start = useCallback((s: Session) => {
    setSession(s);
    setPeople(buildPeople(s.employee));
    setAdded([]);
    setIdx(0);
    setDir(1);
    if (s.employee.status === "verified") {
      setResult({ employee: s.employee, fixed: 0, added: 0, already: true, before: null });
      setPhase("done");
    } else {
      setResult(null);
      setPhase("hook");
    }
  }, []);

  useEffect(() => {
    loadSession(slug)
      .then(start)
      .catch(() => setPhase("error"));
  }, [slug, start]);

  const load = () => {
    setPhase("loading");
    loadSession(slug)
      .then(start)
      .catch(() => setPhase("error"));
  };

  const notMe = async () => {
    setSwitching(true);
    try {
      const s = await switchEmployee(slug);
      start(s);
      window.scrollTo({ top: 0 });
      toast(`Now checking as ${s.employee.first_name}`);
    } catch {
      toast.error("Couldn't find another employee. Please try again.");
    } finally {
      setSwitching(false);
    }
  };

  const go = (next: number) => {
    setDir(next > idx ? 1 : -1);
    setIdx(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    if (!session) return;
    setSubmitting(true);
    const changes: VerifyChanges = {
      self: people[0].values,
      dependents: people.slice(1).map((p) => ({ id: p.depId!, ...p.values })),
      added: added.map((d) => ({
        relation: d.relation,
        first_name: d.first_name,
        last_name: d.last_name,
        dob: d.dob,
        gender: d.gender,
      })),
    };
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: slug, token: session.token, changes }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(SERVER_ERRORS[data.error] ?? "Something went wrong. Please try again.");
        if (data.error === "not_found") load();
        return;
      }
      setResult({
        employee: data.employee,
        fixed: data.fixed,
        added: data.added,
        already: data.already,
        before: session.employee.team,
      });
      setDir(1);
      setPhase("done");
      window.scrollTo({ top: 0 });
    } catch {
      toast.error("You seem to be offline. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const familyIdx = people.length;
  const progress =
    phase === "done" ? 1 : phase === "check" ? 0.34 + 0.56 * (idx / (familyIdx + 1)) : phase === "hook" ? 0.1 : 0.04;
  const step = phase === "done" ? 2 : phase === "check" ? 1 : 0;

  const nextLabel = (i: number) => {
    const p = people[i + 1];
    if (!p) return "Next: anyone missing?";
    return `Next: ${p.values.first_name} (${RELATION_LABEL[p.relation].toLowerCase()})`;
  };

  // Loading and hook share a key: the server-rendered shell fills in without a transition.
  const screenKey = phase === "check" ? `check-${idx}` : phase === "loading" ? "hook" : phase;

  return (
    <PhoneShell>
      <StepProgress value={progress} step={step} />

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <m.div
          key={screenKey}
          custom={dir}
          variants={screenMotion}
          initial="initial"
          animate="animate"
          exit="exit"
          className="flex flex-1 flex-col"
        >
          {phase === "loading" && (
            <HookScreen clientName={clientName} employee={null} switching={false} onNotMe={() => {}} onStart={() => {}} />
          )}

          {phase === "error" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
              <h1 className="text-xl font-bold">We couldn&apos;t load your details</h1>
              <p className="text-muted-foreground">Check your connection and try again.</p>
              <Pressable onClick={load}>
                <RotateCw className="size-4" aria-hidden /> Try again
              </Pressable>
            </div>
          )}

          {phase === "hook" && session && (
            <HookScreen
              clientName={session.employee.company.name}
              employee={session.employee}
              switching={switching}
              onNotMe={notMe}
              onStart={() => {
                setDir(1);
                setIdx(0);
                setPhase("check");
                window.scrollTo({ top: 0 });
              }}
            />
          )}

          {phase === "check" && idx < familyIdx && (
            <>
              <div className="flex-1 px-5 pt-2">
                <CheckHeader
                  label={idx === 0 ? "Back" : `Back to ${people[idx - 1].values.first_name}`}
                  onBack={() => (idx === 0 ? (setDir(-1), setPhase("hook")) : go(idx - 1))}
                />
                <div className="mt-2">
                  <PersonCard
                    person={people[idx]}
                    index={idx}
                    total={familyIdx}
                    onUpdate={(p) => setPeople((all) => all.map((x) => (x.key === p.key ? p : x)))}
                  />
                </div>
              </div>
              <CheckCta person={people[idx]} nextLabel={nextLabel(idx)} onNext={() => go(idx + 1)} />
            </>
          )}

          {phase === "check" && idx === familyIdx && (
            <>
              <div className="flex-1 px-5 pt-2">
                <CheckHeader label={`Back to ${people[idx - 1].values.first_name}`} onBack={() => go(idx - 1)} />
                <div className="mt-2">
                  <FamilyScreen
                    people={people}
                    added={added}
                    onAdd={(d: NewDependent) =>
                      setAdded((a) => [...a, { ...d, localId: `${Date.now()}-${a.length}` }])
                    }
                    onRemove={(id) => setAdded((a) => a.filter((x) => x.localId !== id))}
                  />
                </div>
              </div>
              <StickyCta>
                <Pressable size="lg" className="w-full" disabled={submitting} onClick={submit}>
                  {submitting ? (
                    <m.span animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                      Saving your details…
                    </m.span>
                  ) : (
                    "Submit my details"
                  )}
                </Pressable>
              </StickyCta>
            </>
          )}

          {phase === "done" && result && <DoneScreen result={result} switching={switching} onNotMe={notMe} />}
        </m.div>
      </AnimatePresence>
    </PhoneShell>
  );
}

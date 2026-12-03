"use client";

import { m, useReducedMotion } from "framer-motion";
import { MessageCircle, Trophy } from "lucide-react";
import { useEffect } from "react";
import { COVER_START_LABEL } from "@/lib/clients";
import { pct, plural } from "@/lib/format";
import type { Employee, TeamCount } from "@/lib/types";
import { AnimatedCheck, AnimatedNumber, haptic } from "@/components/kit";
import { StickyCta } from "./shell";

export interface DoneResult {
  employee: Employee;
  fixed: number;
  added: number;
  already: boolean;
  before: TeamCount | null;
}

export function DoneScreen({
  result,
  onNotMe,
  switching,
}: {
  result: DoneResult;
  onNotMe: () => void;
  switching: boolean;
}) {
  const { employee, fixed, added, already, before } = result;
  const reduce = useReducedMotion();
  // Only ever rendered in the browser (after the claim), so window is available.
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/verify/${employee.company.slug}`;

  const after = pct(employee.team.verified, employee.team.total);
  const from = before ? pct(before.verified, before.total) : after;

  useEffect(() => {
    if (already || reduce) return;
    let cancelled = false;
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const colors = ["#4f46e5", "#818cf8", "#c7d2fe", "#22c55e", "#fbbf24"];
      confetti({ particleCount: 110, spread: 80, startVelocity: 42, origin: { y: 0.3 }, colors, disableForReducedMotion: true });
      setTimeout(() => {
        if (!cancelled) confetti({ particleCount: 60, spread: 110, origin: { y: 0.35 }, colors, disableForReducedMotion: true });
      }, 280);
    });
    return () => {
      cancelled = true;
    };
  }, [already, reduce]);

  const message = `Hey! Our cashless hospital cover starts ${COVER_START_LABEL}. It takes 2 minutes to check your details so the hospital recognises you: ${link}`;

  return (
    <>
      <div className="flex flex-1 flex-col items-center gap-6 px-5 pt-8 text-center">
        <m.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="grid size-24 place-items-center rounded-full bg-success text-white shadow-[0_12px_32px_-10px_oklch(0.52_0.12_155/0.7)]"
        >
          <AnimatedCheck className="size-12" delay={0.2} />
        </m.div>

        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">
            You&apos;re all set, {employee.first_name}!
          </h1>
          <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">
            Your details are confirmed for cashless cover from {COVER_START_LABEL}.
          </p>
          {(fixed > 0 || added > 0) && (
            <p className="mt-2 text-sm font-medium text-brand-ink">
              {[fixed > 0 && `${plural(fixed, "detail")} fixed`, added > 0 && `${plural(added, "family member")} added`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>

        {employee.rank != null && (
          <div className="flex w-full items-center gap-3 rounded-2xl bg-brand-soft p-4 text-left">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand shadow-soft">
              <Trophy className="size-5" aria-hidden />
            </span>
            <p className="text-[15px] leading-snug">
              You&apos;re <span className="font-bold">#{employee.rank}</span> in {employee.team.name} to verify
            </p>
          </div>
        )}

        <div className="w-full rounded-2xl border border-border p-4 text-left">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">{employee.team.name} team</p>
            <p className="text-2xl font-bold text-brand">
              <AnimatedNumber value={after} from={from} delay={0.5} format={(n) => `${Math.round(n)}%`} />
            </p>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-brand-soft">
            <m.div
              className="h-full w-full origin-left rounded-full bg-brand"
              initial={{ scaleX: from / 100 }}
              animate={{ scaleX: after / 100 }}
              transition={{ duration: 1.1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {employee.team.verified} of {employee.team.total} teammates have checked
          </p>
        </div>

        <button
          type="button"
          onClick={onNotMe}
          disabled={switching}
          className="min-h-11 px-3 text-sm font-medium text-muted-foreground underline underline-offset-4 disabled:opacity-50"
        >
          {switching ? "Finding another employee…" : "Not you? Try another employee"}
        </button>
      </div>

      <StickyCta>
        <m.a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          whileTap={{ scale: 0.97 }}
          onClick={() => haptic()}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-base font-semibold text-white shadow-[0_8px_20px_-8px_oklch(0.5_0.19_272/0.6)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MessageCircle className="size-5" aria-hidden /> Nudge a teammate on WhatsApp
        </m.a>
      </StickyCta>
    </>
  );
}

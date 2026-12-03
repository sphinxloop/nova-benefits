"use client";

import { m } from "framer-motion";
import { cn } from "@/lib/utils";

const STEPS = ["Start", "Check", "Done"];

/** Phone-width card. Full-bleed on mobile, centred card on desktop. */
export function PhoneShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 justify-center md:py-8">
      <div className="relative flex min-h-[calc(100dvh-1.75rem)] w-full max-w-[440px] flex-col bg-white md:min-h-[780px] md:rounded-[2rem] md:shadow-soft md:ring-1 md:ring-black/5">
        {children}
      </div>
    </main>
  );
}

/** Top progress bar: 0..1 across Start → Check → Done. */
export function StepProgress({ value, step }: { value: number; step: number }) {
  return (
    <div className="px-5 pt-4" aria-label={`Step ${step + 1} of 3: ${STEPS[step]}`} role="group">
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-brand-soft"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
      >
        <m.div
          className="h-full w-full origin-left rounded-full bg-brand"
          style={{ scaleX: Math.max(0.04, value) }}
          initial={false}
          animate={{ scaleX: Math.max(0.04, value) }}
          transition={{ type: "spring", stiffness: 120, damping: 22 }}
        />
      </div>
      <ol className="mt-2 grid grid-cols-3 text-[11px] font-semibold uppercase tracking-wider">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={cn(
              i === 1 && "text-center",
              i === 2 && "text-right",
              i <= step ? "text-brand-ink" : "text-muted-foreground",
            )}
            aria-current={i === step ? "step" : undefined}
          >
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Sticky bottom action area with safe-area padding. */
export function StickyCta({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-white via-white to-white/0 px-5 pt-6 pb-safe md:rounded-b-[2rem]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export const screenMotion = {
  initial: (dir: number) => ({ opacity: 0, x: dir * 28 }),
  animate: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 320, damping: 32 } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -28, transition: { duration: 0.15 } }),
} as const;

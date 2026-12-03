"use client";

import { ArrowRight, CalendarHeart, ShieldCheck, User, Users } from "lucide-react";
import { COVER_START, COVER_START_LABEL } from "@/lib/clients";
import { pct } from "@/lib/format";
import type { Employee } from "@/lib/types";
import { Pressable, useNow } from "@/components/kit";
import { Skeleton } from "@/components/ui/skeleton";
import { StickyCta } from "./shell";

function Countdown() {
  const now = useNow();
  const ms = now ? Math.max(0, COVER_START.getTime() - now.getTime()) : null;
  const days = ms == null ? null : Math.floor(ms / 86_400_000);
  const hours = ms == null ? null : Math.floor((ms % 86_400_000) / 3_600_000);
  const mins = ms == null ? null : Math.floor((ms % 3_600_000) / 60_000);
  const tiles = [
    { label: "days", v: days },
    { label: "hrs", v: hours },
    { label: "mins", v: mins },
  ];
  return (
    <div className="rounded-2xl bg-brand-soft p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-brand-ink">
        <CalendarHeart className="size-4" aria-hidden />
        Cover starts {COVER_START_LABEL}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" aria-live="off">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl bg-white py-2.5 text-center shadow-soft">
            <div className="text-2xl font-bold text-foreground">
              {t.v == null ? <span className="text-muted-foreground/40">––</span> : <span className="tabular">{t.v}</span>}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const AVATAR_TINTS = ["bg-brand text-white", "bg-brand-ink text-white", "bg-[oklch(0.7_0.1_272)] text-white", "bg-[oklch(0.85_0.06_272)] text-brand-ink"];

function SocialProof({ team }: { team: Employee["team"] }) {
  const p = pct(team.verified, team.total);
  const extra = Math.max(0, team.verified - 4);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
      <div className="flex -space-x-2.5" aria-hidden>
        {AVATAR_TINTS.slice(0, Math.min(4, Math.max(1, team.verified))).map((cls, i) => (
          <span key={i} className={`grid size-9 place-items-center rounded-full ring-2 ring-white ${cls}`}>
            <User className="size-4" />
          </span>
        ))}
        {extra > 0 && (
          <span className="grid size-9 place-items-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground ring-2 ring-white">
            +{extra}
          </span>
        )}
      </div>
      <p className="text-sm leading-snug text-muted-foreground">
        {team.verified > 0 ? (
          <>
            <span className="font-semibold text-foreground">{p}% of your {team.name} team</span> has already checked
          </>
        ) : (
          <>
            Be the <span className="font-semibold text-foreground">first in {team.name}</span> to check
          </>
        )}
      </p>
    </div>
  );
}

/** With employee=null this renders the static shell (server-rendered) while the claim loads. */
export function HookScreen({
  clientName,
  employee,
  onStart,
  onNotMe,
  switching,
}: {
  clientName: string;
  employee: Employee | null;
  onStart: () => void;
  onNotMe: () => void;
  switching: boolean;
}) {
  const people = 1 + (employee?.dependents.length ?? 0);
  return (
    <>
      <div className="flex flex-1 flex-col gap-5 px-5 pt-6" aria-busy={!employee}>
        <p className="text-sm font-medium text-muted-foreground">{clientName} · Group health cover</p>
        <div>
          <h1 className="flex items-center gap-2 text-[28px] font-bold leading-tight tracking-tight">
            Hi{" "}
            {employee ? (
              employee.first_name
            ) : (
              <Skeleton className="inline-block h-8 w-28 rounded-lg" aria-label="Loading your name" />
            )}{" "}
            <span aria-hidden>👋</span>
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
            Your family&apos;s cashless hospital cover starts 1 Apr. Take 2 minutes to make sure the hospital
            recognises you.
          </p>
        </div>

        <Countdown />
        {employee ? <SocialProof team={employee.team} /> : <Skeleton className="h-[74px] w-full rounded-2xl" />}

        <ul className="space-y-3 text-[15px]">
          <li className="flex items-start gap-3">
            <Users className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>
              Check name, date of birth and gender for{" "}
              {!employee
                ? "you and your family"
                : people === 1
                  ? "you"
                  : `you and ${people - 1} family member${people > 2 ? "s" : ""}`}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>We never ask about health conditions or medical history.</span>
          </li>
        </ul>

        {employee && (
          <button
            type="button"
            onClick={onNotMe}
            disabled={switching}
            className="mx-auto min-h-11 px-3 text-sm font-medium text-muted-foreground underline underline-offset-4 disabled:opacity-50"
          >
            {switching ? "Finding another employee…" : `Not ${employee.first_name}? Try another employee`}
          </button>
        )}
      </div>

      <StickyCta>
        <Pressable size="lg" className="w-full" onClick={onStart} disabled={!employee}>
          Check my details <ArrowRight className="size-5" aria-hidden />
        </Pressable>
      </StickyCta>
    </>
  );
}

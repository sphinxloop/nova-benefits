"use client";

import { m } from "framer-motion";
import { ArrowUpRight, CalendarClock, Copy, ShieldCheck, Users, Wrench } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber, Pressable, ProgressRing, useNow } from "@/components/kit";
import { CLIENTS, COVER_START_LABEL, daysLeft } from "@/lib/clients";
import { pct } from "@/lib/format";
import type { CompanyCounts } from "@/lib/types";
import { LivePill, useBroadcast, useRefetchOnFocus } from "./use-broadcast";

const SLUGS = CLIENTS.map((c) => c.slug);

async function fetchStats(): Promise<CompanyCounts[]> {
  const res = await fetch("/api/stats", { cache: "no-store" });
  if (!res.ok) throw new Error("stats_failed");
  return (await res.json()).clients;
}

function Stat({ icon: Icon, label, children }: { icon: typeof Users; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-soft">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="size-4 text-brand" aria-hidden /> {label}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{children}</div>
    </div>
  );
}

function ClientCard({ c, days, flash }: { c: CompanyCounts; days: number | null; flash: number }) {
  const p = pct(c.verified, c.total);
  const copy = async () => {
    const url = `${window.location.origin}/verify/${c.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`${c.name} employee link copied`, { description: url });
    } catch {
      toast(url);
    }
  };

  return (
    <article className="relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-black/[0.03]">
      {flash > 0 && (
        <m.span
          key={flash}
          aria-hidden
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-3xl bg-brand-soft/70 ring-2 ring-brand ring-inset"
        />
      )}
      <Link
        href={`/hr/${c.slug}`}
        className="group flex flex-1 flex-col gap-5 p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{c.name}</h2>
            <p className="text-sm text-muted-foreground">HR view</p>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight className="size-5" aria-hidden />
          </span>
        </div>
        <div className="flex items-center gap-5">
          <ProgressRing value={p} size={104} stroke={10} label={`${c.name}: ${p}% verified`}>
            <span className="text-2xl font-bold">
              <AnimatedNumber value={p} format={(n) => `${Math.round(n)}%`} />
            </span>
          </ProgressRing>
          <dl className="grid flex-1 gap-2.5 text-sm">
            <div>
              <dt className="text-muted-foreground">Verified</dt>
              <dd className="text-base font-semibold">
                <AnimatedNumber value={c.verified} /> / {c.total}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Errors fixed</dt>
              <dd className="text-base font-semibold">
                <AnimatedNumber value={c.fixed} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Days to cover</dt>
              <dd className="text-base font-semibold">{days ?? "–"}</dd>
            </div>
          </dl>
        </div>
      </Link>
      <div className="border-t border-border px-5 py-3">
        <Pressable variant="secondary" size="sm" className="w-full" onClick={copy}>
          <Copy className="size-4" aria-hidden /> Copy employee link
        </Pressable>
      </div>
    </article>
  );
}

/** Mirrors ClientCard's box model exactly so nothing shifts when data arrives. */
function CardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-black/[0.03]" aria-hidden>
      <div className="flex flex-1 flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Skeleton className="my-0.5 h-6 w-28 rounded-lg" />
            <Skeleton className="mt-1.5 h-4 w-16 rounded-full" />
          </div>
          <Skeleton className="size-10 rounded-full" />
        </div>
        <div className="flex items-center gap-5">
          <Skeleton className="size-[104px] shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 space-y-1.5 py-0.5">
                <Skeleton className="h-3.5 w-20 rounded-full" />
                <Skeleton className="h-4 w-12 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-border px-5 py-3">
        <Skeleton className="h-11 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function NovaDashboard() {
  const [clients, setClients] = useState<CompanyCounts[] | null>(null);
  const [flash, setFlash] = useState<Record<string, number>>({});
  const now = useNow();
  const days = now ? daysLeft(now) : null;

  const load = useCallback(() => {
    fetchStats()
      .then(setClients)
      .catch(() => toast.error("Couldn't load the latest numbers."));
  }, []);

  useEffect(() => {
    fetchStats()
      .then(setClients)
      .catch(() => toast.error("Couldn't load the latest numbers."));
  }, []);
  useRefetchOnFocus(load);

  const live = useBroadcast(SLUGS, {
    onVerified: (slug, payload) => {
      setClients((cs) => cs?.map((c) => (c.slug === slug ? payload.counts : c)) ?? cs);
      setFlash((f) => ({ ...f, [slug]: (f[slug] ?? 0) + 1 }));
      toast(`${payload.first_name} · ${payload.team} just verified`, {
        description: `${payload.counts.name} · ${payload.action}`,
      });
    },
    onReset: () => load(),
  });

  const totals = clients?.reduce(
    (t, c) => ({ verified: t.verified + c.verified, total: t.total + c.total, fixed: t.fixed + c.fixed }),
    { verified: 0, total: 0, fixed: 0 },
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand">Nova Benefits · Ops</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Census verification</h1>
          <p className="mt-1 text-muted-foreground">
            Employees checking their own details before cover starts {COVER_START_LABEL}.
          </p>
        </div>
        <div className="shrink-0">
          <LivePill live={live} />
        </div>
      </header>

      <section aria-label="Overall totals" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ShieldCheck} label="Verified">
          {totals ? <AnimatedNumber value={pct(totals.verified, totals.total)} format={(n) => `${Math.round(n)}%`} /> : <Skeleton className="h-8 w-16 rounded-lg" />}
        </Stat>
        <Stat icon={Users} label="Employees">
          {totals ? (
            <>
              <AnimatedNumber value={totals.verified} />
              <span className="text-base font-medium text-muted-foreground"> / {totals.total}</span>
            </>
          ) : (
            <Skeleton className="h-8 w-24 rounded-lg" />
          )}
        </Stat>
        <Stat icon={Wrench} label="Errors fixed">
          {totals ? <AnimatedNumber value={totals.fixed} /> : <Skeleton className="h-8 w-14 rounded-lg" />}
        </Stat>
        <Stat icon={CalendarClock} label="Days left">
          {days ?? <Skeleton className="h-8 w-14 rounded-lg" />}
        </Stat>
      </section>

      <section aria-label="Clients" className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clients
          ? clients.map((c) => <ClientCard key={c.slug} c={c} days={days} flash={flash[c.slug] ?? 0} />)
          : SLUGS.map((s) => <CardSkeleton key={s} />)}
      </section>
    </main>
  );
}

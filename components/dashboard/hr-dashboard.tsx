"use client";

import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  Download,
  RotateCcw,
  Search,
  Sparkles,
  UserRoundPlus,
  VenusAndMars,
  Type,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber, Pressable, ProgressRing, StatusChip, haptic, useNow } from "@/components/kit";
import { COVER_START_LABEL, daysLeft } from "@/lib/clients";
import { describeAction, FIELD_LABEL, formatValue, pct, RELATION_LABEL, timeAgo } from "@/lib/format";
import type { ClientStats, HrEmployee } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LivePill, useBroadcast, useRefetchOnFocus } from "./use-broadcast";

interface FeedItem {
  id: string;
  first_name: string;
  team: string;
  action: string;
  at: string;
  fresh?: boolean;
}

const ERROR_TYPES = [
  { key: "dob", label: "Date of birth", Icon: CalendarDays },
  { key: "name", label: "Name spelling", Icon: Type },
  { key: "gender", label: "Gender", Icon: VenusAndMars },
  { key: "dependent", label: "Missing dependent", Icon: UserRoundPlus },
] as const;

type Filter = "all" | "pending" | "verified" | "changed";

interface HrData {
  stats: ClientStats;
  employees: HrEmployee[];
}

async function fetchHr(slug: string): Promise<HrData> {
  const res = await fetch(`/api/hr/${slug}`, { cache: "no-store" });
  if (!res.ok) throw new Error("hr_failed");
  return res.json();
}

function historyFeed(stats: ClientStats): FeedItem[] {
  return stats.recent.map((r, i) => ({
    id: `h-${i}-${r.at}`,
    first_name: r.first_name,
    team: r.team,
    action: describeAction(r.fixed, r.added),
    at: r.at,
  }));
}

function Card({ className, children, ...rest }: React.ComponentProps<"section">) {
  return (
    <section className={cn("rounded-3xl bg-white p-5 shadow-soft ring-1 ring-black/[0.03]", className)} {...rest}>
      {children}
    </section>
  );
}

function CardTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{children}</h2>
      {aside}
    </div>
  );
}

function Leaderboard({ teams }: { teams: ClientStats["teams"] }) {
  const ranked = [...teams].sort((a, b) => pct(b.verified, b.total) - pct(a.verified, a.total) || a.name.localeCompare(b.name));
  return (
    <ol className="space-y-3">
      {ranked.map((t, i) => {
        const p = pct(t.verified, t.total);
        return (
          <m.li key={t.name} layout transition={{ type: "spring", stiffness: 300, damping: 30 }} className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold",
                i === 0 ? "bg-brand text-white" : "bg-brand-soft text-brand-ink",
              )}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold">{t.name}</span>
                <span className="tabular text-muted-foreground">
                  {t.verified}/{t.total} ·{" "}
                  <span className="font-semibold text-foreground">
                    <AnimatedNumber value={p} format={(n) => `${Math.round(n)}%`} />
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-brand-soft">
                <m.div
                  className="h-full w-full origin-left rounded-full bg-brand"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: p / 100 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.05 * i }}
                />
              </div>
            </div>
          </m.li>
        );
      })}
    </ol>
  );
}

function Feed({ items }: { items: FeedItem[] }) {
  const now = useNow();
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No one has verified yet.</p>;
  return (
    <ul className="space-y-2" aria-live="polite" aria-label="Live activity">
      <AnimatePresence initial={false}>
        {items.map((f) => (
          <m.li
            key={f.id}
            layout
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={cn(
              "flex items-start gap-3 rounded-2xl p-3 transition-colors duration-1000",
              f.fresh ? "bg-success-soft" : "bg-canvas",
            )}
          >
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-success" aria-hidden />
            <p className="min-w-0 flex-1 text-sm leading-snug">
              <span className="font-semibold">
                {f.first_name} · {f.team}
              </span>{" "}
              <span className="text-muted-foreground">just {f.action}</span>
            </p>
            <span className="shrink-0 text-xs text-muted-foreground tabular">{now ? timeAgo(f.at, now.getTime()) : ""}</span>
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function EmployeeSheet({ e, onClose }: { e: HrEmployee | null; onClose: () => void }) {
  return (
    <Sheet open={!!e} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[85dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-[1.75rem] border-0 bg-white"
      >
        {e && (
          <>
            <SheetHeader className="px-5 pt-5">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" aria-hidden />
              <SheetTitle className="text-xl font-bold">
                {e.first_name} {e.last_name}
              </SheetTitle>
              <SheetDescription>
                {e.emp_code} · {e.team}
              </SheetDescription>
              <div className="mt-2">
                <StatusChip status={e.status} />
              </div>
            </SheetHeader>
            <div className="space-y-3 px-5 pt-2 pb-safe">
              {e.changes.length === 0 ? (
                <p className="rounded-2xl bg-canvas p-4 text-sm text-muted-foreground">
                  {e.status === "verified"
                    ? "Confirmed everything as it was. No changes."
                    : "Hasn't verified yet. These are the details HR originally sent."}
                </p>
              ) : (
                e.changes.map((c, i) => (
                  <div key={i} className="rounded-2xl border border-border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {c.who === "self" ? "Employee" : `${RELATION_LABEL[c.who]} · ${c.who_name}`} ·{" "}
                      {FIELD_LABEL[c.field] ?? c.field}
                    </p>
                    {c.field === "dependent_added" ? (
                      <p className="mt-1.5 font-semibold text-success">+ {c.new}</p>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[15px]">
                        <s className="text-muted-foreground">{formatValue(c.field, c.old)}</s>
                        <ArrowRight className="size-4 text-muted-foreground" aria-label="changed to" />
                        <span className="font-semibold">{formatValue(c.field, c.new)}</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function EmployeeList({ employees, onOpen }: { employees: HrEmployee[]; onOpen: (e: HrEmployee) => void }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(30);

  const counts = useMemo(
    () => ({
      all: employees.length,
      pending: employees.filter((e) => e.status !== "verified").length,
      verified: employees.filter((e) => e.status === "verified").length,
      changed: employees.filter((e) => e.changes.length > 0).length,
    }),
    [employees],
  );

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return employees
      .filter((e) =>
        filter === "all"
          ? true
          : filter === "pending"
            ? e.status !== "verified"
            : filter === "verified"
              ? e.status === "verified"
              : e.changes.length > 0,
      )
      .filter((e) => !s || `${e.first_name} ${e.last_name} ${e.emp_code} ${e.team}`.toLowerCase().includes(s))
      .sort((a, b) => (b.verified_at ?? "").localeCompare(a.verified_at ?? "") || a.emp_code.localeCompare(b.emp_code));
  }, [employees, q, filter]);

  return (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, code or team"
          aria-label="Search employees"
          className="h-12 w-full rounded-2xl border border-input bg-white pr-3 pl-10 text-base outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/20"
        />
      </div>
      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter employees">
        {(["all", "pending", "verified", "changed"] as Filter[]).map((f) => (
          <Pressable
            key={f}
            role="tab"
            aria-selected={filter === f}
            size="sm"
            variant={filter === f ? "primary" : "outline"}
            className="shrink-0 rounded-full capitalize"
            onClick={() => setFilter(f)}
          >
            {f} <span className="tabular font-medium">{counts[f]}</span>
          </Pressable>
        ))}
      </div>

      <ul className="mt-3 divide-y divide-border">
        {shown.slice(0, limit).map((e) => (
          <li key={e.id}>
            <m.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                haptic();
                onOpen(e);
              }}
              className="grid min-h-16 w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl px-2 py-3 text-left hover:bg-canvas sm:grid-cols-[1fr_8rem_7rem_6rem]"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {e.first_name} {e.last_name}
                </span>
                <span className="block text-sm text-muted-foreground sm:hidden">
                  {e.team} · {e.emp_code}
                </span>
                <span className="hidden text-sm text-muted-foreground sm:block">{e.emp_code}</span>
              </span>
              <span className="hidden text-sm text-muted-foreground sm:block">{e.team}</span>
              <span className="row-span-2 flex flex-col items-end gap-1 sm:row-span-1 sm:items-start">
                <StatusChip status={e.status} />
                {e.changes.length > 0 && (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-brand-soft px-2 text-xs font-semibold text-brand-ink sm:hidden">
                    <Sparkles className="size-3" aria-hidden /> Changed
                  </span>
                )}
              </span>
              <span className="hidden sm:block">
                {e.changes.length > 0 && (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-brand-soft px-2 text-xs font-semibold text-brand-ink">
                    <Sparkles className="size-3" aria-hidden /> Changed
                  </span>
                )}
              </span>
            </m.button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No employees match.</p>}
      {shown.length > limit && (
        <Pressable variant="outline" size="sm" className="mt-3 w-full" onClick={() => setLimit((l) => l + 50)}>
          Show {Math.min(50, shown.length - limit)} more
        </Pressable>
      )}
    </>
  );
}

function ResetButton({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const reset = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/hr/${slug}/reset`, { method: "POST" });
      if (!res.ok) throw new Error();
      toast.success("Demo reset to its starting state");
      setOpen(false);
      onDone();
    } catch {
      toast.error("Reset failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Pressable variant="outline" onClick={() => setOpen(true)}>
        <RotateCcw className="size-4" aria-hidden /> Reset demo
      </Pressable>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Reset the demo?</DialogTitle>
            <DialogDescription>
              This restores all three demo clients to their starting data. Verifications and fixes made during the demo
              will be cleared, and open employee links will get a fresh employee.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <DialogClose render={<Button variant="outline" className="h-11 rounded-xl" />}>Cancel</DialogClose>
            <Button className="h-11 rounded-xl" onClick={reset} disabled={busy}>
              {busy ? "Resetting…" : "Reset demo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function HrSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-44 rounded-3xl bg-white lg:col-span-3" />
      <Skeleton className="h-72 rounded-3xl bg-white" />
      <Skeleton className="h-72 rounded-3xl bg-white lg:col-span-2" />
    </div>
  );
}

export function HrDashboard({ slug, name }: { slug: string; name: string }) {
  const [stats, setStats] = useState<ClientStats | null>(null);
  const [employees, setEmployees] = useState<HrEmployee[] | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const now = useNow();
  const refetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback((data: HrData, resetFeed: boolean) => {
    setStats(data.stats);
    setEmployees(data.employees);
    setFeed((cur) => (cur.length && !resetFeed ? cur : historyFeed(data.stats)));
  }, []);

  const load = useCallback(
    (opts: { resetFeed?: boolean } = {}) => {
      fetchHr(slug)
        .then((d) => apply(d, !!opts.resetFeed))
        .catch(() => toast.error("Couldn't load the latest data."));
    },
    [slug, apply],
  );

  useEffect(() => {
    fetchHr(slug)
      .then((d) => apply(d, true))
      .catch(() => toast.error("Couldn't load the latest data."));
  }, [slug, apply]);
  useRefetchOnFocus(() => load());

  const live = useBroadcast([slug], {
    onVerified: (_s, p) => {
      setStats((s) => (s ? { ...s, ...p.counts } : s));
      const id = `l-${Date.now()}`;
      setFeed((f) =>
        [{ id, first_name: p.first_name, team: p.team, action: p.action, at: new Date().toISOString(), fresh: true }, ...f].slice(0, 12),
      );
      setTimeout(() => setFeed((f) => f.map((x) => (x.id === id ? { ...x, fresh: false } : x))), 2500);
      if (refetchTimer.current) clearTimeout(refetchTimer.current);
      refetchTimer.current = setTimeout(() => load(), 400);
    },
    onReset: () => load({ resetFeed: true }),
  });

  const open = openId == null ? null : (employees?.find((e) => e.id === openId) ?? null);

  const p = stats ? pct(stats.verified, stats.total) : 0;
  const days = now ? daysLeft(now) : null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16 sm:px-6 sm:pt-8">
      <Link
        href="/"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground hover:bg-black/[0.03]"
      >
        <ChevronLeft className="size-4" aria-hidden /> All clients
      </Link>
      <header className="mt-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand">HR view</p>
          <h1 className="mt-0.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{name}</h1>
          <p className="mt-1 text-muted-foreground">
            Cover starts {COVER_START_LABEL} ·{" "}
            <span className="tabular inline-block min-w-[3ch]">{days ?? ""}</span> days left
          </p>
        </div>
        <div className="shrink-0">
          <LivePill live={live} />
        </div>
      </header>

      {!stats || !employees ? (
        <HrSkeleton />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-3" aria-label="Summary">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_1fr] md:items-center">
              <div className="flex items-center gap-5">
                <ProgressRing value={p} size={112} stroke={11}>
                  <span className="text-[26px] font-bold">
                    <AnimatedNumber value={p} format={(n) => `${Math.round(n)}%`} />
                  </span>
                </ProgressRing>
                <dl className="space-y-2">
                  <div>
                    <dt className="text-sm text-muted-foreground">Verified</dt>
                    <dd className="text-xl font-bold">
                      <AnimatedNumber value={stats.verified} />
                      <span className="text-base font-medium text-muted-foreground"> / {stats.total}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Pending</dt>
                    <dd className="text-xl font-bold">
                      <AnimatedNumber value={stats.total - stats.verified} />
                    </dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">
                  Errors fixed by employees · <AnimatedNumber value={stats.fixed} />
                </p>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ERROR_TYPES.map(({ key, label, Icon }) => (
                    <li key={key} className="rounded-2xl bg-canvas p-3">
                      <Icon className="size-4 text-brand" aria-hidden />
                      <p className="mt-2 text-2xl font-bold">
                        <AnimatedNumber value={stats.by_type[key]} />
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">{label}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2 border-t border-border pt-5 sm:flex-row">
              <m.a
                href={`/api/hr/${slug}/csv`}
                download
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  haptic();
                  toast.success("Clean file downloading", { description: "All employees and dependents, with changed fields marked." });
                }}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_oklch(0.5_0.19_272/0.6)] outline-none hover:bg-brand-ink focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Download className="size-4" aria-hidden /> Download clean file
              </m.a>
              <ResetButton slug={slug} onDone={() => load({ resetFeed: true })} />
            </div>
          </Card>

          <div className="min-w-0 space-y-4">
            <Card aria-label="Team leaderboard">
              <CardTitle>Team leaderboard</CardTitle>
              <Leaderboard teams={stats.teams} />
            </Card>
            <Card aria-label="Live activity">
              <CardTitle aside={<span className="size-2 rounded-full bg-success live-dot" aria-hidden />}>Live activity</CardTitle>
              <Feed items={feed} />
            </Card>
          </div>

          <Card className="min-w-0 lg:col-span-2" aria-label="Employees">
            <CardTitle aside={<span className="text-sm text-muted-foreground">Tap to see changes</span>}>Employees</CardTitle>
            <EmployeeList employees={employees} onOpen={(e) => setOpenId(e.id)} />
          </Card>
        </div>
      )}

      <EmployeeSheet e={open} onClose={() => setOpenId(null)} />
    </main>
  );
}

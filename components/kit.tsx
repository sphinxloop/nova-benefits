"use client";

import { animate, m, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { forwardRef, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export function haptic() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(10);
  } catch {
    /* unsupported */
  }
}

const TAP = { scale: 0.97 };
const SPRING = { type: "spring", stiffness: 500, damping: 30 } as const;

type Variant = "primary" | "secondary" | "ghost" | "outline" | "success";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-[0_8px_20px_-8px_oklch(0.5_0.19_272/0.6)] hover:bg-brand-ink",
  secondary: "bg-brand-soft text-brand-ink hover:bg-[oklch(0.93_0.04_272)]",
  ghost: "bg-transparent text-foreground hover:bg-black/[0.04]",
  outline: "border border-border bg-white text-foreground hover:bg-black/[0.02]",
  success: "bg-success-soft text-success hover:bg-[oklch(0.93_0.05_155)]",
};

export interface PressableProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  haptics?: boolean;
}

/** Button with spring tap-scale, haptic tick and ≥44px tap target. */
export const Pressable = forwardRef<HTMLButtonElement, PressableProps>(function Pressable(
  { className, variant = "primary", size = "md", haptics = true, onClick, type = "button", ...props },
  ref,
) {
  return (
    <m.button
      ref={ref}
      type={type}
      whileTap={props.disabled ? undefined : TAP}
      transition={SPRING}
      onClick={(e) => {
        if (haptics) haptic();
        onClick?.(e);
      }}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-2xl font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[oklch(0.94_0.012_272)] disabled:text-muted-foreground disabled:shadow-none",
        size === "sm" && "min-h-11 px-3.5 text-sm",
        size === "md" && "min-h-12 px-5 text-[15px]",
        size === "lg" && "min-h-14 px-6 text-base",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
});

/** Number that counts up/down to its value. */
export function AnimatedNumber({
  value,
  format = (n) => Math.round(n).toLocaleString("en-IN"),
  className,
  duration = 0.9,
  from: fromValue = 0,
  delay = 0,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  duration?: number;
  from?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(fromValue);
  const [initialText] = useState(() => format(fromValue));

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduce) {
      node.textContent = format(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration,
      delay,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        node.textContent = format(v);
      },
    });
    from.current = value;
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce, duration]);

  return (
    <span ref={ref} className={cn("tabular", className)}>
      {initialText}
    </span>
  );
}

/** Circular progress ring that fills to `value` (0-100). */
export function ProgressRing({
  value,
  size = 88,
  stroke = 9,
  className,
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${Math.round(clamped)}% verified`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--brand-soft)" strokeWidth={stroke} />
        <m.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - clamped / 100) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center" aria-hidden>
        {children}
      </div>
    </div>
  );
}

/** Check-mark that draws itself. */
export function AnimatedCheck({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <m.path
        d="M5 12.5l4.2 4.2L19 7"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: "easeOut", delay }}
      />
    </svg>
  );
}

/** Horizontal bar that animates its width. */
export function Bar({ value, className, barClassName, delay = 0 }: { value: number; className?: string; barClassName?: string; delay?: number }) {
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-brand-soft", className)}>
      <m.div
        className={cn("h-full w-full origin-left rounded-full bg-brand", barClassName)}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.max(0, Math.min(100, value)) / 100 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
      />
    </div>
  );
}

// One shared clock for countdowns and "x min ago" labels.
let nowSnapshot = 0;
function subscribeClock(cb: () => void) {
  nowSnapshot = Date.now();
  const id = setInterval(() => {
    nowSnapshot = Date.now();
    cb();
  }, 15_000);
  queueMicrotask(cb);
  return () => clearInterval(id);
}

/** Current time (refreshing every 15s), null during SSR/hydration to avoid mismatches. */
export function useNow(): Date | null {
  const t = useSyncExternalStore(
    subscribeClock,
    () => nowSnapshot || null,
    () => null,
  );
  return t ? new Date(t) : null;
}

export function StatusChip({ status }: { status: "pending" | "claimed" | "verified" }) {
  const map = {
    verified: { label: "Verified", cls: "bg-success-soft text-success" },
    claimed: { label: "In progress", cls: "bg-brand-soft text-brand-ink" },
    pending: { label: "Pending", cls: "bg-warn-soft text-warn" },
  } as const;
  const s = map[status];
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold", s.cls)}>
      {s.label}
    </span>
  );
}

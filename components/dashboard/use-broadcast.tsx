"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import type { BroadcastPayload } from "@/lib/types";

interface Handlers {
  onVerified?: (slug: string, payload: BroadcastPayload) => void;
  onReset?: (slug: string) => void;
}

/** Subscribe to `client:{slug}` broadcast channels. Returns whether all are live. */
export function useBroadcast(slugs: readonly string[], handlers: Handlers) {
  const onVerified = useEffectEvent((slug: string, payload: BroadcastPayload) => handlers.onVerified?.(slug, payload));
  const onReset = useEffectEvent((slug: string) => handlers.onReset?.(slug));
  const [live, setLive] = useState(false);
  const key = slugs.join(",");

  useEffect(() => {
    const supabase = browserClient();
    const ready = new Set<string>();
    const list = key.split(",").filter(Boolean);
    const channels = list.map((slug) =>
      supabase
        .channel(`client:${slug}`)
        .on("broadcast", { event: "verified" }, ({ payload }) => onVerified(slug, payload as BroadcastPayload))
        .on("broadcast", { event: "reset" }, () => onReset(slug))
        .subscribe((status) => {
          if (status === "SUBSCRIBED") ready.add(slug);
          else ready.delete(slug);
          setLive(ready.size === list.length);
        }),
    );
    return () => {
      channels.forEach((c) => supabase.removeChannel(c));
    };
  }, [key]);

  return live;
}

/** Refetch when the tab becomes visible again (safety net for sleeping phones/laptops). */
export function useRefetchOnFocus(fn: () => void) {
  const run = useEffectEvent(fn);
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
}

export function LivePill({ live }: { live: boolean }) {
  return (
    <span
      className="inline-flex h-7 w-[6.5rem] items-center justify-center gap-1.5 rounded-full bg-white px-2.5 text-xs font-semibold text-muted-foreground shadow-soft"
      aria-live="polite"
    >
      <span className={`size-2 rounded-full ${live ? "live-dot bg-success" : "bg-muted-foreground/40"}`} aria-hidden />
      {live ? "Live" : "Connecting"}
    </span>
  );
}

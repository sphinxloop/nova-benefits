"use client";

import { LazyMotion, MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

// Motion features load after first paint to keep the initial bundle small.
const loadFeatures = () => import("./motion-features").then((m) => m.default);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 400, damping: 32 }}>
        {children}
        <Toaster
          position="top-center"
          offset={40}
          toastOptions={{
            className: "!rounded-2xl !shadow-soft !border-border !text-sm",
          }}
        />
      </MotionConfig>
    </LazyMotion>
  );
}

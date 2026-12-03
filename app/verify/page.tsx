"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CLIENTS, tokenKey } from "@/lib/clients";
import { Skeleton } from "@/components/ui/skeleton";

/** /verify → the client this browser already has an employee for, else a random one. */
export default function VerifyRandom() {
  const router = useRouter();
  useEffect(() => {
    let slug: string | undefined;
    try {
      slug = CLIENTS.find((c) => localStorage.getItem(tokenKey(c.slug)))?.slug;
    } catch {
      /* ignore */
    }
    slug ??= CLIENTS[Math.floor(Math.random() * CLIENTS.length)].slug;
    router.replace(`/verify/${slug}`);
  }, [router]);

  return (
    <main className="flex flex-1 justify-center md:py-8">
      <div className="flex w-full max-w-[440px] flex-col gap-4 bg-white px-5 pt-10 md:rounded-[2rem]" aria-busy="true">
        <Skeleton className="h-4 w-40 rounded-full" />
        <Skeleton className="h-9 w-48 rounded-xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </main>
  );
}

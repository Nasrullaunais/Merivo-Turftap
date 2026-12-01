import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";

/** A plain band and the sheet under it, for a pay page that is loading or can't be found. */
export function PayFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="tt-band tt-grain h-72 sm:h-80" />
      <div className="tt-sheet">
        <div className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:pt-10">{children}</div>
      </div>
    </>
  );
}

/** The pay page's shape while it loads: the steps, then the ticket beside them. */
export function PaySkeleton({ label }: { label: string }) {
  return (
    <PayFrame>
      <div
        role="status"
        aria-label={label}
        className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10"
      >
        <div className="grid content-start gap-6">
          <div className="flex justify-between px-4">
            {[0, 1, 2, 3].map((dot) => (
              <Skeleton key={dot} className="size-10 rounded-full" />
            ))}
          </div>
          <div className="grid gap-5 rounded-[2rem] bg-[var(--tt-panel)] p-6 shadow-[var(--tt-shadow-card)]">
            <Skeleton className="h-14 w-64 rounded-lg" />
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-52 rounded-[1.5rem]" />
          </div>
        </div>
        <Skeleton className="h-96 rounded-[1.5rem]" />
      </div>
    </PayFrame>
  );
}

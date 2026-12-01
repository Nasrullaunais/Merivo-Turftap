import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";

import m from "../../i18n/en/memberships";

/** The buy page's shape while the plan loads: the days, the ticket and the price card. */
export function BuySkeleton({ children }: { children?: ReactNode }) {
  return (
    <>
      <div aria-hidden className="tt-band tt-grain h-64 sm:h-80" />
      <div className="tt-sheet">
        <div className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:pt-10">
          {children ?? (
            <div
              role="status"
              aria-label={m.plans.loading}
              className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10"
            >
              <div className="grid content-start gap-7">
                <Skeleton className="h-9 w-72 rounded-lg" />
                <div className="flex gap-2 overflow-hidden">
                  {Array.from({ length: 8 }, (_, day) => (
                    <Skeleton key={day} className="h-20 w-15 shrink-0 rounded-2xl" />
                  ))}
                </div>
                <Skeleton className="h-80 rounded-[1.5rem]" />
              </div>
              <div className="tt-action-card grid gap-5 p-6">
                <Skeleton className="h-12 w-44 rounded-lg bg-white/15" />
                <Skeleton className="h-20 rounded-lg bg-white/15" />
                <Skeleton className="h-13 rounded-full bg-white/15" />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

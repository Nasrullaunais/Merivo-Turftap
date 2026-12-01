import { Skeleton } from "@heroui/react";

import m from "../../i18n/en/booking";

/** The confirm step's shape while the resource and venue load: the ticket, then the cobalt price card. */
export function ConfirmSkeleton() {
  return (
    <div
      role="status"
      aria-label={m.loading}
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10"
    >
      <div className="grid overflow-hidden rounded-[1.5rem] bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)]">
        <Skeleton className="h-36 rounded-none sm:h-44" />
        <div className="grid gap-5 p-5">
          <div className="flex justify-between">
            <Skeleton className="h-9 w-32 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-16 w-28 rounded-xl" />
            <Skeleton className="h-2 flex-1 rounded-full" />
            <Skeleton className="h-16 w-28 rounded-xl" />
          </div>
        </div>
        <div className="h-[4.75rem] bg-cobalt" />
      </div>
      <div className="tt-action-card grid gap-5 p-6">
        <Skeleton className="h-12 w-48 rounded-lg bg-white/15" />
        <Skeleton className="h-8 w-full rounded-full bg-white/15" />
        <Skeleton className="h-20 w-full rounded-lg bg-white/15" />
        <Skeleton className="h-13 rounded-full bg-white/15" />
      </div>
    </div>
  );
}

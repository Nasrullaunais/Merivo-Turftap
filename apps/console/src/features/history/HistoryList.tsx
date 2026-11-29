import type { Venue } from "@turftap/contract/client";
import { ChevronDown, History, SearchX } from "lucide-react";

import { EmptyState } from "../../components/EmptyState";
import { HistoryTimeline } from "../../components/HistoryTimeline";
import { LoadingButton } from "../../components/LoadingButton";
import { SkeletonRows } from "../../components/SkeletonRows";
import m from "../../i18n/en/history";
import { type HistoryChoice, NO_CHOICE, useHistoryList } from "./useHistoryList";

const DEVICE_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const SKELETON_ROWS = 6;

type Props = { choice: HistoryChoice; venues: Venue[] };

/** HIS-03: every change in the tenant the person may see, newest first, older ones on request. */
export function HistoryList({ choice, venues }: Props) {
  const venueById = new Map(venues.map((venue) => [venue.id, venue]));
  // Tenant-wide changes have no venue; the first venue's clock is the tenant's clock.
  const tenantTimeZone = venues[0]?.timeZone ?? DEVICE_TIME_ZONE;
  const list = useHistoryList(choice, tenantTimeZone);
  const isNarrowed = JSON.stringify(choice) !== JSON.stringify(NO_CHOICE);

  if (!list.data) return <SkeletonRows label={m.loading} rows={SKELETON_ROWS} />;
  const { entries, total } = list.data;
  if (entries.length === 0)
    return (
      <EmptyState hue="plain" icon={isNarrowed ? SearchX : History}>
        {isNarrowed ? m.noMatches : m.none}
      </EmptyState>
    );
  return (
    <section aria-label={m.title} className="grid gap-4 tt-panel p-4 sm:p-5">
      <p aria-live="polite" className="text-sm text-muted tabular-nums">
        {m.count(total)}
      </p>
      <HistoryTimeline
        key={JSON.stringify(choice)}
        label={m.title}
        entries={entries}
        timeZoneOf={(entry) =>
          (entry.venueId !== null && venueById.get(entry.venueId)?.timeZone) || tenantTimeZone
        }
        venueNameOf={
          venues.length > 1
            ? (entry) => (entry.venueId === null ? undefined : venueById.get(entry.venueId)?.name)
            : undefined
        }
      />
      {list.hasNextPage && (
        <LoadingButton
          variant="secondary"
          icon={ChevronDown}
          isPending={list.isFetchingNextPage}
          onPress={() => void list.fetchNextPage()}
          className="justify-self-center"
        >
          {m.more}
        </LoadingButton>
      )}
    </section>
  );
}

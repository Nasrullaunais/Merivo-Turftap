import { createFileRoute, redirect } from "@tanstack/react-router";
import { onVenueClock } from "@turftap/ui";
import { useState } from "react";

import { useMediaQuery } from "../../../components/useMediaQuery";
import { canOpen } from "../../../config/routePermissions";
import { FilterChips, FilterPanel } from "../../../features/history/HistoryFilters";
import { HistoryHero } from "../../../features/history/HistoryHero";
import { HistoryList } from "../../../features/history/HistoryList";
import {
  NO_CHOICE,
  useHistoryList,
  useHistoryVenues,
  useStaffChoices,
} from "../../../features/history/useHistoryList";
import m from "../../../i18n/en/history";
import { PageLayout, TwoColumns } from "../../../layout/PageLayout";

/** Tailwind's `xl`, where `TwoColumns` puts the filters beside the list. */
const BESIDE = "(min-width: 80rem)";
const DEVICE_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const Route = createFileRoute("/_signedIn/_tenant/history")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/history")) throw redirect({ to: "/" });
  },
  component: HistoryPage,
});

function HistoryPage() {
  const [choice, setChoice] = useState(NO_CHOICE);
  const [now] = useState(() => new Date());
  const { data: venues } = useHistoryVenues();
  const people = useStaffChoices();
  const isBeside = useMediaQuery(BESIDE);
  // Tenant-wide changes have no venue; the first venue's clock is the tenant's clock.
  const timeZone = venues?.[0]?.timeZone ?? DEVICE_TIME_ZONE;
  const list = useHistoryList(choice, timeZone);
  const filters = {
    choice,
    onChange: setChoice,
    staff: people.isError ? null : people.data,
    venues: venues ?? [],
  };
  const timeline = (
    <HistoryList
      list={list}
      choice={choice}
      onClear={() => setChoice(NO_CHOICE)}
      venues={venues}
      tenantTimeZone={timeZone}
    />
  );
  return (
    <PageLayout title={m.title}>
      <HistoryHero
        choice={choice}
        onChange={setChoice}
        today={venues ? onVenueClock(now, timeZone).date : undefined}
        total={list.data?.total}
        recent={list.data?.entries ?? []}
        isUpdating={list.isPlaceholderData}
        filters={isBeside ? undefined : <FilterChips {...filters} />}
      />
      {isBeside ? <TwoColumns main={timeline} side={<FilterPanel {...filters} />} /> : timeline}
    </PageLayout>
  );
}

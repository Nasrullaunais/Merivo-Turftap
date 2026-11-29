import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { canOpen } from "../../../config/routePermissions";
import { HistoryFilters } from "../../../features/history/HistoryFilters";
import { HistoryList } from "../../../features/history/HistoryList";
import {
  NO_CHOICE,
  useHistoryVenues,
  useStaffChoices,
} from "../../../features/history/useHistoryList";
import m from "../../../i18n/en/history";
import { PageLayout, TwoColumns } from "../../../layout/PageLayout";

export const Route = createFileRoute("/_signedIn/_tenant/history")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/history")) throw redirect({ to: "/" });
  },
  component: HistoryPage,
});

function HistoryPage() {
  const [choice, setChoice] = useState(NO_CHOICE);
  const { data: venues } = useHistoryVenues();
  const { data: staff } = useStaffChoices();
  return (
    <PageLayout title={m.title}>
      <TwoColumns
        main={venues ? <HistoryList choice={choice} venues={venues} /> : null}
        side={
          <HistoryFilters
            choice={choice}
            onChange={setChoice}
            staff={staff ?? []}
            venues={venues ?? []}
          />
        }
      />
    </PageLayout>
  );
}

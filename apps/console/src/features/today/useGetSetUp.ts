import { useQuery } from "@tanstack/react-query";
import { MAX_PAGE_SIZE, type MyTenant } from "@turftap/contract";
import type { Resource, Venue } from "@turftap/contract/client";
import {
  listResourcesOptions,
  listStaffOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";
import { useEffect, useState } from "react";

/** Long enough to see the last tick pop and the bar fill before the panel folds away. */
const FOLD_DELAY_MS = 1200;
/** `--tt-dur-3`, the time `Collapse` takes to fold shut. */
const FOLD_MS = 320;

export type StepKey = "venue" | "resources" | "payment" | "staff";

export type SetUpStep = {
  key: StepKey;
  isDone: boolean;
  isOptional: boolean;
  /** Waits for an earlier step: resources and payment need a venue first. */
  isLocked: boolean;
  /** The venue the step's button opens. */
  venueId?: number;
  /** Venues the step names: the ones added, or the ones still to finish. */
  names?: string[];
  count?: number;
};

export type SetUpPanel = {
  steps: SetUpStep[];
  /** Steps done since the last visit: their ticks pop. */
  popped: Set<StepKey>;
  isFolding: boolean;
};

type Memory = { seen: StepKey[]; done: boolean };
type Phase = "waiting" | "skipped" | "shown" | "folding" | "gone";

const memoryKey = (tenantId: number) => `turftap.getSetUp.${tenantId}`;

function recall(tenantId: number): Memory | undefined {
  try {
    const stored = JSON.parse(localStorage.getItem(memoryKey(tenantId)) ?? "null") as Memory | null;
    return Array.isArray(stored?.seen) ? stored : undefined;
  } catch {
    return undefined;
  }
}

function stepsFrom(venues: Venue[], resources: Resource[], staffCount: number): SetUpStep[] {
  const venueIds = new Set(venues.map((venue) => venue.id));
  const bookable = resources.filter((resource) => venueIds.has(resource.venueId));
  const withResources = new Set(bookable.map((resource) => resource.venueId));
  const unpaid = venues.filter((venue) => !venue.payAtVenue && !venue.bankAccount);
  const noVenue = venues.length === 0;
  return [
    {
      key: "venue",
      isDone: !noVenue,
      isOptional: false,
      isLocked: false,
      names: venues.map((venue) => venue.name),
    },
    {
      key: "resources",
      isDone: bookable.length > 0,
      isOptional: false,
      isLocked: noVenue,
      venueId: (venues.find((venue) => !withResources.has(venue.id)) ?? venues[0])?.id,
      count: bookable.length,
    },
    {
      key: "payment",
      isDone: !noVenue && unpaid.length === 0,
      isOptional: false,
      isLocked: noVenue,
      venueId: unpaid[0]?.id,
      names: venues.length > 1 ? unpaid.map((venue) => venue.name) : undefined,
    },
    { key: "staff", isDone: staffCount > 1, isOptional: true, isLocked: false, count: staffCount },
  ];
}

/**
 * TOD-05: the Owner's steps to a first booking, worked out from what they can already read.
 * Once every required step is done the panel folds away, and it never comes back for this tenant.
 */
export function useGetSetUp(tenant: MyTenant) {
  const [memory] = useState(() => recall(tenant.id));
  const isOwner = tenant.role === "OWNER";
  const [phase, setPhase] = useState<Phase>(() =>
    !isOwner || memory?.done ? "skipped" : "waiting",
  );

  // The same queries as the rest of Today, so they cost nothing extra.
  const venues = useQuery({
    ...listVenuesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
  const resources = useQuery({
    ...listResourcesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
  const staff = useQuery({
    ...listStaffOptions({ query: { size: 1 } }),
    enabled: isOwner && !memory?.done,
    select: (reply) => reply.data.totalElements,
  });

  const steps =
    isOwner && venues.data && resources.data && staff.data !== undefined
      ? stepsFrom(venues.data, resources.data, staff.data)
      : undefined;
  const isSetUp = steps?.every((step) => step.isOptional || step.isDone) ?? false;

  // A tenant set up before the Owner ever saw the panel (on another device, or before it existed)
  // never shows it.
  if (steps && phase === "waiting") setPhase(isSetUp && !memory ? "skipped" : "shown");

  const remembered =
    steps && !memory?.done
      ? JSON.stringify({
          seen: steps.filter((step) => step.isDone).map((step) => step.key),
          // Once folded (or never needed), it stays done even if a step comes undone later.
          done: isSetUp || (phase !== "waiting" && phase !== "shown"),
        } satisfies Memory)
      : undefined;
  useEffect(() => {
    if (remembered) localStorage.setItem(memoryKey(tenant.id), remembered);
  }, [remembered, tenant.id]);

  useEffect(() => {
    if (phase === "shown" && isSetUp) {
      const timer = setTimeout(() => setPhase("folding"), FOLD_DELAY_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "folding") {
      const timer = setTimeout(() => setPhase("gone"), FOLD_MS);
      return () => clearTimeout(timer);
    }
  }, [phase, isSetUp]);

  const isPending =
    venues.isPending || resources.isPending || (phase === "waiting" && staff.isPending);
  const activeIds = new Set(venues.data?.map((venue) => venue.id));
  const nothingYet =
    !!venues.data &&
    !!resources.data &&
    !resources.data.some((resource) => activeIds.has(resource.venueId)) &&
    !venues.data.some((venue) => venue.hasGym);
  const panel: SetUpPanel | undefined =
    steps && (phase === "shown" || phase === "folding")
      ? {
          steps,
          popped: new Set(
            steps
              .filter((step) => step.isDone && !memory?.seen.includes(step.key))
              .map((step) => step.key),
          ),
          isFolding: phase === "folding",
        }
      : undefined;

  return {
    /** Today waits for these so the first thing it shows is what stays. */
    isReady: !isPending,
    /** Nothing bookable and no gym: the rest of Today would be empty boxes. */
    nothingYet,
    panel,
  };
}

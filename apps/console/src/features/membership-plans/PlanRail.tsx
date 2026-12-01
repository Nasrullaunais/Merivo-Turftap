import { Skeleton } from "@heroui/react";
import type { MembershipPlan, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { ArrowRight, BadgeCheck, MapPin, PowerOff } from "lucide-react";
import { useState } from "react";

import { AddCard, CARD_LINK } from "../../components/CardGrid";
import { sweepIndex } from "../../components/look";
import { StatePill } from "../../components/StatePill";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/membershipPlans";
import { TurnOffPlan } from "./TurnOffPlan";

type Gym = Pick<Venue, "id" | "name">;

type Props = {
  plans: MembershipPlan[];
  /** The gyms on show; with more than one, each gym's plans sit under its name. */
  gyms: Gym[];
  activeOn: (planId: number) => number | undefined;
  onSell?: (plan: MembershipPlan) => void;
  canTurnOff: boolean;
  /** Adds a plan at that gym. */
  onAdd?: (venueId: number) => void;
};

const SKELETON_PLANS = 4;
const RAIL =
  "-mx-1 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto px-1 pt-1 pb-3 [scrollbar-width:thin] sm:mx-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0 sm:[grid-template-columns:repeat(auto-fill,minmax(14rem,1fr))]";

/** The plans still loading, shaped like their price cards (under a gym's name when grouped). */
export function PlanRailSkeleton({ isGrouped = false }: { isGrouped?: boolean }) {
  return (
    <section role="status" aria-label={m.loading} className="grid min-w-0 gap-3">
      <h2 className="text-lg font-semibold">{m.plans}</h2>
      {isGrouped && <Skeleton className="mt-1 h-4 w-36 rounded" />}
      <div className={RAIL}>
        {Array.from({ length: SKELETON_PLANS }, (_, index) => (
          <div
            key={index}
            style={sweepIndex(index)}
            className="grid w-60 shrink-0 animate-tt-rise gap-3 tt-card p-4 sm:w-auto"
          >
            <Skeleton className="h-9 w-20 rounded-lg" />
            <Skeleton className="h-3.5 w-1/2 rounded" />
            <Skeleton className="h-4 w-1/3 rounded" />
            <div className="flex items-center justify-between border-t border-[var(--tt-line)] pt-3">
              <Skeleton className="h-3 w-16 rounded" />
              <Skeleton className="size-8 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** MEM-01: the plans on sale as price cards in a row, each gym's under its name; pressing one sells it. */
export function PlanRail({ plans, gyms, onAdd, ...cards }: Props) {
  const [isShowingOff, setShowingOff] = useState(false);
  const turnedOff = plans.filter((plan) => !plan.active);
  const listed = plans.filter((plan) => plan.active || isShowingOff);
  const onSaleCount = plans.length - turnedOff.length;
  const isGrouped = gyms.length > 1;
  const groups = gyms
    .map((gym) => ({ gym, plans: listed.filter((plan) => plan.venueId === gym.id) }))
    .filter((group) => group.plans.length > 0 || onAdd);
  const firstIndexOf = groups.map((_, at) =>
    groups.slice(0, at).reduce((sum, group) => sum + group.plans.length + 1, 0),
  );

  return (
    <section aria-labelledby="plans-heading" className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plans-heading" className="flex items-center gap-2 text-lg font-semibold">
          {m.plans}
          <span
            key={onSaleCount}
            className="grid h-6 min-w-6 animate-tt-pop place-items-center rounded-full bg-[var(--tt-field)] px-1.5 text-xs font-semibold text-muted tabular-nums"
          >
            {onSaleCount}
          </span>
        </h2>
        {turnedOff.length > 0 && (
          <button
            type="button"
            aria-pressed={isShowingOff}
            onClick={() => setShowingOff(!isShowingOff)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted outline-none tt-t1 hover:bg-[var(--tt-hover)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-pressed:bg-[var(--tt-field)] aria-pressed:text-foreground"
          >
            <PowerOff aria-hidden size={14} />
            {m.turnedOffCount(turnedOff.length)}
          </button>
        )}
      </div>
      {groups.length === 0 ? (
        <p className="animate-tt-rise text-sm text-muted">{m.noneOnSale}</p>
      ) : (
        groups.map(({ gym, plans: ofGym }, at) => (
          <GymPlans
            key={gym.id}
            gym={isGrouped ? gym : undefined}
            plans={ofGym}
            firstIndex={firstIndexOf[at]!}
            onAdd={onAdd && (() => onAdd(gym.id))}
            {...cards}
          />
        ))
      )}
    </section>
  );
}

type GymPlansProps = Omit<Props, "gyms" | "onAdd"> & {
  /** Named only when there is more than one gym. */
  gym: Gym | undefined;
  firstIndex: number;
  onAdd?: () => void;
};

function GymPlans({ gym, plans, firstIndex, onAdd, ...cards }: GymPlansProps) {
  const shown = usePresence(plans, (plan) => plan.id);
  const list = (
    <ul aria-label={gym?.name ?? m.plans} className={RAIL}>
      {shown.map((present, index) => (
        <li
          key={present.key}
          style={sweepIndex(firstIndex + index)}
          inert={present.isLeaving}
          className={`flex w-60 shrink-0 snap-start animate-tt-card-in [animation-delay:calc(min(var(--i),11)*40ms)] sm:w-auto ${present.isLeaving ? "tt-leaving" : ""}`}
        >
          <PlanCard plan={present.item} active={cards.activeOn(present.item.id)} {...cards} />
        </li>
      ))}
      {onAdd && (
        <AddCard
          label={m.addTitle}
          onPress={onAdd}
          className="w-60 shrink-0 snap-start sm:w-auto"
        />
      )}
    </ul>
  );
  if (!gym) return list;
  return (
    <div className="grid min-w-0 gap-2 pt-1">
      <h3 className="inline-flex min-w-0 items-center gap-1.5 px-1 text-sm font-medium text-muted">
        <MapPin aria-hidden size={14} className="shrink-0 tt-hue-membership text-[var(--tt-hue)]" />
        <span className="truncate">{gym.name}</span>
      </h3>
      {list}
    </div>
  );
}

type CardProps = {
  plan: MembershipPlan;
  active: number | undefined;
  onSell?: (plan: MembershipPlan) => void;
  canTurnOff: boolean;
};

function PlanCard({ plan, active, onSell, canTurnOff }: CardProps) {
  const [count, ...unit] = m.length(plan.lengthCount, plan.lengthUnit).split(" ");
  const canSell = plan.active && onSell;
  return (
    <article
      aria-label={plan.name}
      className={`group relative isolate flex w-full flex-col gap-2.5 overflow-hidden tt-card tt-hue-membership p-4 ${canSell ? "active:scale-[0.985]" : ""} ${plan.active ? "" : "opacity-60 saturate-50"}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 tt-glow opacity-70 transition-opacity duration-(--tt-dur-2) group-hover:opacity-100"
      />
      <div className="flex items-start justify-between gap-2">
        <p aria-hidden className="flex items-baseline gap-1.5 leading-none">
          <span className="text-4xl font-bold tracking-tight text-[var(--tt-hue)] tabular-nums">
            {count}
          </span>
          <span className="text-sm font-medium text-muted">{unit.join(" ")}</span>
        </p>
        {plan.active && canTurnOff && (
          <span className="relative z-[2] -me-1.5 -mt-1.5">
            <TurnOffPlan plan={plan} />
          </span>
        )}
      </div>
      <div className="grid min-w-0 gap-0.5">
        <h3 className="truncate font-semibold">
          {canSell ? (
            <button
              type="button"
              onClick={() => onSell(plan)}
              className={`max-w-full cursor-pointer truncate text-start ${CARD_LINK}`}
            >
              <span className="sr-only">{m.sellPrefix}</span> {plan.name}
            </button>
          ) : (
            plan.name
          )}
        </h3>
        <span className="text-lg font-semibold tabular-nums tt-hue-money text-[color-mix(in_oklab,var(--tt-hue)_80%,black)]">
          {formatMoney(plan.price)}
        </span>
      </div>
      <div className="mt-auto flex min-h-8 items-center justify-between gap-2 border-t border-[var(--tt-line)] pt-3 text-sm">
        {plan.active ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted">
            <BadgeCheck aria-hidden size={14} className="shrink-0 text-[var(--tt-hue)]" />
            <span className="tabular-nums">{m.activeCount(active ?? 0)}</span>
          </span>
        ) : (
          <StatePill tone="off" icon={PowerOff} label={m.turnedOff} />
        )}
        {canSell && (
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--tt-field)] text-muted transition-[background-color,color] duration-(--tt-dur-2) group-hover:bg-[var(--tt-hue)] group-hover:text-white"
          >
            <ArrowRight
              size={16}
              className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
            />
          </span>
        )}
      </div>
    </article>
  );
}

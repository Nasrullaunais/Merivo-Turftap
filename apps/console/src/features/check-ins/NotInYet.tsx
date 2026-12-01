import { Skeleton } from "@heroui/react";
import { checkInRefusal } from "@turftap/contract";
import { ApiError, daysFrom, formatMoney } from "@turftap/ui";
import { Banknote, ChevronRight, CircleAlert, LogIn, UsersRound } from "lucide-react";
import { useRef, useState } from "react";

import { Avatar } from "../../components/Avatar";
import { CARD_LINK, CardCell, CardGrid } from "../../components/CardGrid";
import { useGlide } from "../../components/useGlide";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/checkIns";
import memberships from "../../i18n/en/memberships";
import { InMark } from "./MembershipCheckIn";
import { type DeskCustomer, useCheckIn } from "./useCheckIns";

/** Long enough to see the tick land before the card steps aside. */
const TICK_SHOWN_MS = 1100;
const CARD_MIN = "17rem";
const SKELETON_FACES = 3;
// MEM-06 reminds the customer 3 days before the end; the days turn amber from then on.
const ENDING_SOON_DAYS = 3;

type Props = {
  faces: DeskCustomer[];
  today: string;
  timeZone: string;
  canCheckIn: boolean;
  canTakeCash: boolean;
  /** `cash` opens them with the cash form ready. */
  onOpen: (customer: DeskCustomer, cash?: boolean) => void;
};

/**
 * MEM-05: everyone who can come in today and hasn't, as cards. A regular is checked in from
 * their card in one press; pressing the name opens them at the desk.
 */
export function NotInYet({ faces, ...card }: Props) {
  // While a tick shows, the list holds still so the card doesn't jump or vanish under it.
  const [frozen, setFrozen] = useState<DeskCustomer[]>();
  const holds = useRef(0);
  const shown = usePresence(frozen ?? faces, (face) => face.id);
  const glide = useGlide<HTMLDivElement>();
  const hold = () => {
    holds.current += 1;
    setFrozen((current) => current ?? faces);
  };
  const release = () => {
    holds.current -= 1;
    if (holds.current === 0) setFrozen(undefined);
  };

  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="not-in-yet" className="grid min-w-0 gap-3">
      <Heading count={faces.length} />
      <div ref={glide}>
        <CardGrid label={m.notInYet} min={CARD_MIN}>
          {shown.map((present, index) => (
            <CardCell key={present.key} glide={present.key} present={present} index={index}>
              <FaceCard face={present.item} {...card} onHold={hold} onRelease={release} />
            </CardCell>
          ))}
        </CardGrid>
      </div>
    </section>
  );
}

function Heading({ count }: { count?: number }) {
  return (
    <h2 id="not-in-yet" className="flex items-center gap-2 px-1 text-lg font-semibold">
      <UsersRound aria-hidden size={18} className="tt-hue-membership text-[var(--tt-hue)]" />
      {m.notInYet}
      {count !== undefined && (
        <span
          key={count}
          className="grid h-6 min-w-6 animate-tt-pop place-items-center rounded-full bg-[var(--tt-field)] px-1.5 text-xs font-semibold text-muted tabular-nums"
        >
          {count}
        </span>
      )}
    </h2>
  );
}

/** The board while it loads, shaped like its cards. */
export function NotInYetSkeleton() {
  return (
    <section role="status" aria-label={m.loadingFaces} className="grid min-w-0 gap-3">
      <Heading />
      <CardGrid min={CARD_MIN}>
        {Array.from({ length: SKELETON_FACES }, (_, index) => (
          <li key={index} style={sweepIndex(index)} className="flex animate-tt-rise">
            <div className="flex w-full items-center gap-3 tt-card p-3">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3.5 w-3/5 rounded" />
                <Skeleton className="h-3 w-2/5 rounded" />
              </div>
              <Skeleton className="h-11 w-28 rounded-xl" />
            </div>
          </li>
        ))}
      </CardGrid>
    </section>
  );
}

type CardProps = Omit<Props, "faces"> & {
  face: DeskCustomer;
  onHold: () => void;
  onRelease: () => void;
};

function FaceCard({ face, today, timeZone, canCheckIn, canTakeCash, onOpen, ...on }: CardProps) {
  const checkIn = useCheckIn();
  const [inAt, setInAt] = useState<string>();
  const refused = checkIn.error instanceof ApiError ? checkIn.error : undefined;
  const { membership } = face;
  const isUsable = checkInRefusal(membership, today) === undefined;
  const left = daysFrom(today, membership.endsOn);

  const press = () => {
    on.onHold();
    checkIn.mutate(
      { body: { membershipId: membership.id } },
      {
        onSuccess: (reply) => {
          setInAt(m.clock(reply.data.checkedInAt, timeZone));
          setTimeout(on.onRelease, TICK_SHOWN_MS);
        },
        onError: on.onRelease,
      },
    );
  };

  return (
    <article
      aria-label={face.name}
      className={`group/card relative flex w-full flex-wrap items-center gap-x-3 gap-y-2 tt-card p-3 active:scale-[0.985] ${inAt ? "tt-saved" : ""}`}
    >
      <span className="relative shrink-0">
        <Avatar
          name={face.name}
          size={44}
          className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover/card:scale-110"
        />
        {face.owes && (
          <span
            aria-hidden
            className="absolute -end-0.5 -top-0.5 tt-dot tt-tone-watch shadow-[0_0_0_2px_var(--tt-panel)]"
          />
        )}
      </span>
      <div className="grid min-w-32 flex-1 gap-0.5">
        <h3 className="truncate font-semibold">
          <button
            type="button"
            onClick={() => onOpen(face)}
            className={`max-w-full cursor-pointer truncate text-start ${CARD_LINK}`}
          >
            {face.name}
          </button>
        </h3>
        <span className="truncate text-sm text-muted">{membership.planName}</span>
        {face.owes ? (
          <span className="truncate text-xs font-semibold tabular-nums tt-tone-watch tt-tone-text">
            {memberships.balance} {formatMoney(membership.balance)}
          </span>
        ) : (
          <span
            className={`text-xs tabular-nums ${left <= ENDING_SOON_DAYS ? "font-semibold tt-tone-watch tt-tone-text" : "text-muted"}`}
          >
            {memberships.daysLeft(left)}
          </span>
        )}
      </div>
      <div
        key={inAt ? "in" : "out"}
        className="relative z-[2] ms-auto shrink-0 animate-tt-pop empty:hidden"
      >
        {inAt ? (
          <InMark label={m.inAt(inAt)} />
        ) : isUsable && canCheckIn ? (
          <LoadingButton
            icon={LogIn}
            aria-label={m.checkInWho(face.name)}
            isPending={checkIn.isPending}
            onPress={press}
            className="tt-accept h-11 rounded-xl"
          >
            {m.checkIn}
          </LoadingButton>
        ) : face.owes && canTakeCash ? (
          <button
            type="button"
            aria-label={m.takeCashFrom(face.name)}
            onClick={() => onOpen(face, true)}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold outline-none select-none tt-t1 tt-tone-watch bg-[color-mix(in_oklab,var(--tt-tone)_14%,var(--tt-panel))] tt-tone-text hover:bg-[var(--tt-tone)] hover:text-white focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.96]"
          >
            <Banknote aria-hidden size={16} />
            {m.takeCash}
          </button>
        ) : (
          <ChevronRight
            aria-hidden
            size={18}
            className="pointer-events-none text-muted transition-transform duration-(--tt-dur-2) group-hover/card:translate-x-0.5"
          />
        )}
      </div>
      {refused && (
        <p
          role="alert"
          className="inline-flex basis-full animate-tt-rise items-center gap-2 rounded-lg px-3 py-2 text-sm tt-tone-bad tt-tone-text bg-[color-mix(in_oklab,var(--tt-tone)_9%,transparent)]"
        >
          <CircleAlert aria-hidden size={16} className="shrink-0" />
          {refused.message}
        </p>
      )}
    </article>
  );
}

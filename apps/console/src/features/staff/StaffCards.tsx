import { Button, Skeleton } from "@heroui/react";
import { phoneShown } from "@turftap/contract";
import type { Staff, Venue } from "@turftap/contract/client";
import { Phone, SearchX, Send, Users } from "lucide-react";
import { useEffect, useRef } from "react";

import { AddCard, CardCell, CardGrid } from "../../components/CardGrid";
import { EmptyState } from "../../components/EmptyState";
import { IconAction } from "../../components/IconAction";
import { sweepIndex } from "../../components/look";
import { useGlide } from "../../components/useGlide";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/staff";
import { TOUCH_SIZE } from "./roleLook";
import { ReachStrip } from "./RoleReach";
import { RemoveStaff, RoleBlock, RolePicker } from "./StaffActions";
import { StaffFace } from "./StaffFace";
import { isOnlyOwner, whoIs } from "./staffModel";
import { StaffVenues } from "./StaffVenues";

const CARD_MIN = "20rem";
const SKELETON_CARDS = 3;
const STRIP_MARKS = 6;

/** Cards still loading, in the shape of the cards that replace them. */
export function StaffCardsSkeleton() {
  return (
    <div role="status" aria-label={m.loading}>
      <CardGrid min={CARD_MIN}>
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <li key={index} style={sweepIndex(index)} className="flex animate-tt-card-in">
            <div className="grid w-full overflow-hidden rounded-[20px] tt-card">
              <div className="flex items-center gap-3 p-4 pb-3">
                <Skeleton className="size-12 shrink-0 rounded-full" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-1/2 rounded" />
                  <Skeleton className="h-3 w-1/3 rounded" />
                </div>
              </div>
              <div className="grid gap-3 px-4 pb-4">
                <Skeleton className="h-14 rounded-xl" />
                <div className="flex gap-1 ps-1">
                  {Array.from({ length: STRIP_MARKS }, (_, mark) => (
                    <Skeleton key={mark} className="size-[22px] rounded-md" />
                  ))}
                </div>
              </div>
              <div className="flex min-h-14 items-center border-t border-[var(--tt-line)] px-4">
                <Skeleton className="h-7 w-24 rounded-lg" />
              </div>
            </div>
          </li>
        ))}
      </CardGrid>
    </div>
  );
}

type Props = {
  /** Everyone on the page before filters, for the only-Owner rule. */
  all: Staff[];
  shown: Staff[];
  /** People just added: once the add window closes, their cards scroll into view and land. */
  landingIds: ReadonlySet<number>;
  /** A face pressed in the header: that card scrolls into view and flashes; `at` repeats it. */
  spot?: { id: number; at: number };
  myUserId: number;
  tenantName: string;
  venues: Venue[] | undefined;
  /** Owners: change roles and venues, remove. */
  canManage: boolean;
  /** Owners: send the sign-in link again. */
  onTell?: (person: Staff) => void;
  /** Owners: while they are the whole team, a dashed card beside theirs adds the next person. */
  onAdd?: () => void;
  onShowEveryone: () => void;
};

/** SIG-04 to SIG-06: each person as a card with their role, what it opens and where they work. */
export function StaffCards({
  all,
  shown,
  landingIds,
  spot,
  onAdd,
  onShowEveryone,
  ...card
}: Props) {
  const present = usePresence(shown, (person) => person.id);
  const glide = useGlide<HTMLDivElement>();
  if (present.length === 0)
    return all.length > 0 ? (
      <EmptyState
        hue="people"
        icon={SearchX}
        action={
          <Button variant="tertiary" onPress={onShowEveryone}>
            {m.showEveryone}
          </Button>
        }
      >
        {m.noMatches}
      </EmptyState>
    ) : (
      <EmptyState hue="people" icon={Users}>
        {m.none}
      </EmptyState>
    );
  return (
    <div ref={glide}>
      <CardGrid label={m.title} min={CARD_MIN}>
        {present.map((one, index) => (
          <CardCell
            key={one.key}
            glide={one.key}
            present={{ ...one, isNew: landingIds.has(one.item.id) }}
            index={index}
          >
            <StaffCard
              person={one.item}
              staff={all}
              isLanding={landingIds.has(one.item.id)}
              spotAt={spot?.id === one.item.id ? spot.at : undefined}
              {...card}
            />
          </CardCell>
        ))}
        {onAdd && all.length === 1 && <AddCard label={m.inviteFirst} onPress={onAdd} />}
      </CardGrid>
    </div>
  );
}

type CardProps = Omit<
  Props,
  "all" | "shown" | "landingIds" | "spot" | "onAdd" | "onShowEveryone"
> & {
  person: Staff;
  staff: Staff[];
  isLanding: boolean;
  spotAt: number | undefined;
};

function StaffCard({
  person,
  staff,
  isLanding,
  spotAt,
  myUserId,
  tenantName,
  ...props
}: CardProps) {
  const { venues, canManage, onTell } = props;
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!isLanding && !spotAt) return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    card.current?.scrollIntoView?.({
      behavior: calm ? "auto" : "smooth",
      block: spotAt ? "center" : "nearest",
    });
  }, [isLanding, spotAt]);
  const isMe = person.userId === myUserId;
  const onlyOwner = isOnlyOwner(person, staff);
  const who = whoIs(person);
  return (
    <article
      ref={card}
      className="relative isolate flex w-full scroll-m-6 flex-col overflow-hidden rounded-[20px] tt-card"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 tt-glow tt-hue-people"
      />
      {spotAt && (
        <span
          key={spotAt}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[2] tt-flash tt-hue-people [animation-delay:var(--tt-dur-3)]"
        />
      )}
      <header className="flex items-start gap-3 p-4 pb-3">
        <StaffFace name={person.name} size={48} />
        <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
          <h3 className="flex min-w-0 items-center gap-2">
            <span
              title={who}
              className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight break-words tabular-nums"
            >
              {who}
            </span>
            {isMe && (
              <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent-soft-foreground">
                {m.you}
              </span>
            )}
          </h3>
          {person.name ? (
            <a
              href={`tel:${person.phone}`}
              className="inline-flex items-center gap-1.5 justify-self-start rounded-md text-sm text-muted tabular-nums outline-none tt-t1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
            >
              <Phone aria-hidden size={13} />
              {phoneShown(person.phone)}
            </a>
          ) : (
            <span className="text-sm text-muted">{m.noName}</span>
          )}
        </div>
        <div className="-me-1.5 -mt-1 flex shrink-0">
          {onTell && !isMe && (
            <IconAction
              icon={Send}
              label={m.tellFor(who)}
              hint={m.tell}
              className={TOUCH_SIZE}
              onPress={() => onTell(person)}
            />
          )}
          {canManage && (
            <RemoveStaff
              person={person}
              isMe={isMe}
              isOnlyOwner={onlyOwner}
              tenantName={tenantName}
            />
          )}
        </div>
      </header>
      <div className="grid gap-3 px-4 pb-4">
        {canManage ? (
          <RolePicker person={person} isMe={isMe} isOnlyOwner={onlyOwner} />
        ) : (
          <RoleBlock role={person.role} />
        )}
        <ReachStrip role={person.role} className="ps-1" />
      </div>
      <footer className="mt-auto flex min-h-14 items-center border-t border-[var(--tt-line)] px-4 py-2.5">
        <StaffVenues person={person} canManage={canManage} venues={venues} />
      </footer>
    </article>
  );
}

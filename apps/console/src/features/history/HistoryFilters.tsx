import { Popover, Skeleton } from "@heroui/react";
import {
  HISTORY_ACTIONS,
  type HistoryAction,
  type HistorySubjectType,
  phoneShown,
} from "@turftap/contract";
import type { Staff, Venue } from "@turftap/contract/client";
import {
  ChevronDown,
  type LucideIcon,
  MapPin,
  Plus,
  Shapes,
  SlidersHorizontal,
  User,
  Users,
  X,
} from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Label, Radio, RadioGroup } from "react-aria-components";

import { Avatar } from "../../components/Avatar";
import { Collapse } from "../../components/Collapse";
import { actionLook, SUBJECT_LOOK } from "../../components/historyLook";
import { HUE_COLOUR, sweepIndex, TONE_COLOUR } from "../../components/look";
import { SmoothHeight } from "../../components/SmoothHeight";
import m from "../../i18n/en/history";
import { type HistoryChoice, isNarrowed, KIND_ORDER, NO_CHOICE } from "./useHistoryList";

const EVERY = "every";
/** `--tt-dur-3`, the time `Collapse` takes to unfold. */
const UNFOLD_MS = 320;
const PANEL_PADDING_PX = 20;
/** Marks the side panel, which scrolls on its own when taller than the screen. */
const SCROLLS = "data-scrolls";
const SKELETON_PEOPLE = 4;
/** People shown before the rest fold behind "+ 6 more", so a big team doesn't bury the kinds. */
const PEOPLE_SHOWN = 8;

export type FilterProps = {
  choice: HistoryChoice;
  onChange: (choice: HistoryChoice) => void;
  /** `undefined` while loading, `null` when this person can't see the staff list. */
  staff: Staff[] | null | undefined;
  venues: Venue[];
};

const nameOf = (person: Staff) => person.name ?? phoneShown(person.phone);
const actionsOf = (subject: HistorySubjectType) =>
  HISTORY_ACTIONS[subject].map((what) => `${subject}.${what}` as HistoryAction);
const hueOf = (colour: string) => ({ "--tt-hue": colour }) as CSSProperties;

// A pill that picks: its icon sits in a round tile of what it picks, which turns solid when on.
const PICK_PILL =
  "group inline-flex h-10 max-w-full shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)] ps-1 pe-3.5 text-sm font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,box-shadow,scale,translate] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-px hover:border-[color-mix(in_oklab,var(--tt-hue)_45%,transparent)] hover:bg-[color-mix(in_oklab,var(--tt-hue)_6%,var(--tt-panel))] hover:shadow-[var(--tt-shadow-card)] data-pressed:translate-y-0 data-pressed:scale-[0.97] data-focus-visible:ring-2 data-focus-visible:ring-focus data-selected:border-[color-mix(in_oklab,var(--tt-hue)_55%,transparent)] data-selected:bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] data-selected:ring-2 data-selected:ring-[color-mix(in_oklab,var(--tt-hue)_20%,transparent)] pointer-coarse:h-11";
const PICK_TILE =
  "grid size-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--tt-hue)_14%,var(--tt-panel))] text-[var(--tt-hue)] transition-[background-color,color,scale] duration-(--tt-dur-2) group-hover:scale-105 group-data-selected:bg-[var(--tt-hue)] group-data-selected:text-white";

type PickItem = { id: string; label: string; colour: string; face: ReactNode };

type PicksProps = {
  name: string;
  label: string;
  value: string | number | undefined;
  onPick: (id: string | undefined) => void;
  picks: PickItem[];
  hideLabel?: boolean;
  /** One row that scrolls sideways on a phone, for pills under a chip. */
  isRow?: boolean;
  /** With more pills than this, the rest wait behind a "+ 6 more" pill. */
  foldAfter?: number;
};

/** One filter as pills, all in view; the first pill picks everything again. */
function Picks(props: PicksProps) {
  const { name, label, value, onPick, picks, hideLabel, isRow, foldAfter } = props;
  const [isUnfolded, setUnfolded] = useState(false);
  const isFolded = !isUnfolded && foldAfter !== undefined && picks.length > foldAfter + 1;
  const picked = value === undefined ? EVERY : String(value);
  const shown = isFolded ? picks.filter((pick, at) => at < foldAfter || pick.id === picked) : picks;
  const pill = (pick: PickItem, index: number) => (
    <Radio
      key={pick.id}
      value={pick.id}
      aria-label={pick.label}
      className={PICK_PILL}
      style={{ ...hueOf(pick.colour), ...sweepIndex(index) }}
    >
      {pick.face}
      <span className="truncate">{pick.label}</span>
    </Radio>
  );
  return (
    <RadioGroup
      name={name}
      orientation="horizontal"
      value={picked}
      onChange={(next) => onPick(next === EVERY ? undefined : next)}
      className="grid gap-2.5"
    >
      <Label className={hideLabel ? "sr-only" : "text-sm font-medium text-muted"}>{label}</Label>
      <SmoothHeight className="-m-1">
        <div className="grid gap-2 p-1">
          <div
            className={`flex gap-2 tt-sweep ${isRow ? "-m-1 p-1 max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:flex-wrap" : "flex-wrap"}`}
          >
            {shown.map(pill)}
            {isFolded && (
              <button
                type="button"
                onClick={() => setUnfolded(true)}
                style={hueOf(picks[0]!.colour)}
                className={`${PICK_PILL} border-dashed ps-3 text-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97]`}
              >
                <Plus aria-hidden size={15} />
                {m.filters.more(picks.length - shown.length)}
              </button>
            )}
          </div>
        </div>
      </SmoothHeight>
    </RadioGroup>
  );
}

const iconFace = (Icon: LucideIcon) => (
  <span aria-hidden className={PICK_TILE}>
    <Icon size={15} strokeWidth={2.25} />
  </span>
);

/** A named person by their face; someone known only by phone number gets the person icon. */
const personFace = (person: Staff) =>
  person.name ? (
    <span className="grid shrink-0 rounded-full transition-[scale,box-shadow] duration-(--tt-dur-2) group-hover:scale-105 group-data-selected:shadow-[0_0_0_2px_var(--tt-hue)]">
      <Avatar name={person.name} size={32} />
    </span>
  ) : (
    iconFace(User)
  );

export function PersonPicks({
  choice,
  onChange,
  staff,
  hideLabel,
}: FilterProps & { hideLabel?: boolean }) {
  if (staff === null) return null;
  if (!staff)
    return (
      <div role="status" aria-label={m.filters.loadingPeople} className="flex flex-wrap gap-2">
        {Array.from({ length: SKELETON_PEOPLE }, (_, at) => (
          <Skeleton key={at} className="h-10 w-28 rounded-full" />
        ))}
      </div>
    );
  return (
    <Picks
      name="person"
      foldAfter={PEOPLE_SHOWN}
      label={m.filters.person}
      hideLabel={hideLabel}
      value={choice.userId}
      onPick={(id) => onChange({ ...choice, userId: id === undefined ? undefined : Number(id) })}
      picks={[
        {
          id: EVERY,
          label: m.filters.everyone,
          colour: HUE_COLOUR.people,
          face: iconFace(Users),
        },
        ...[...staff]
          .sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
          .map((person) => ({
            id: String(person.userId),
            label: nameOf(person),
            colour: HUE_COLOUR.people,
            face: personFace(person),
          })),
      ]}
    />
  );
}

export function KindPicks({
  choice,
  onChange,
  hideLabel,
}: Pick<FilterProps, "choice" | "onChange"> & { hideLabel?: boolean }) {
  return (
    <Picks
      name="kind"
      label={m.filters.kind}
      hideLabel={hideLabel}
      value={choice.subjectType}
      onPick={(id) =>
        onChange({
          ...choice,
          subjectType: id as HistorySubjectType | undefined,
          action: undefined,
        })
      }
      picks={[
        {
          id: EVERY,
          label: m.filters.everything,
          colour: HUE_COLOUR.plain,
          face: iconFace(Shapes),
        },
        ...KIND_ORDER.map((subject) => ({
          id: subject,
          label: m.subjects[subject],
          colour: HUE_COLOUR[SUBJECT_LOOK[subject].hue],
          face: iconFace(SUBJECT_LOOK[subject].icon),
        })),
      ]}
    />
  );
}

/** "What happened" for the picked kind, each in the tone it ends in; folds open under the kind. */
export function ActionPicks({
  choice,
  onChange,
  hideLabel,
  isRow,
}: Pick<FilterProps, "choice" | "onChange"> & { hideLabel?: boolean; isRow?: boolean }) {
  // Kept while folding shut, so the pills don't vanish before the fold closes.
  const [subject, setSubject] = useState(choice.subjectType);
  if (choice.subjectType && choice.subjectType !== subject) setSubject(choice.subjectType);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!choice.subjectType) return;
    // Once the fold has opened, the side panel scrolls (alone) to show what just unfolded.
    const timer = setTimeout(() => {
      const unfolded = box.current;
      const panel = unfolded?.closest<HTMLElement>(`[${SCROLLS}]`);
      if (!unfolded || !panel) return;
      const below = unfolded.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom;
      if (below > 0) panel.scrollBy({ top: below + PANEL_PADDING_PX, behavior: "smooth" });
    }, UNFOLD_MS);
    return () => clearTimeout(timer);
  }, [choice.subjectType]);
  return (
    <Collapse isOpen={choice.subjectType !== undefined}>
      {subject && (
        <div ref={box} className={hideLabel ? "pt-1" : "pt-4"}>
          <Picks
            key={subject}
            name="action"
            label={m.filters.action}
            hideLabel={hideLabel}
            isRow={isRow}
            value={choice.action}
            onPick={(id) => onChange({ ...choice, action: id as HistoryAction | undefined })}
            picks={[
              {
                id: EVERY,
                label: m.filters.anyAction,
                colour: HUE_COLOUR[SUBJECT_LOOK[subject].hue],
                face: iconFace(SUBJECT_LOOK[subject].icon),
              },
              ...actionsOf(subject).map((action) => {
                const look = actionLook(action);
                return {
                  id: action,
                  label: m.actions[action],
                  colour: look.tone
                    ? TONE_COLOUR[look.tone]
                    : HUE_COLOUR[SUBJECT_LOOK[subject].hue],
                  face: iconFace(look.icon),
                };
              }),
            ]}
          />
        </div>
      )}
    </Collapse>
  );
}

export function VenuePicks({
  choice,
  onChange,
  venues,
  hideLabel,
}: FilterProps & { hideLabel?: boolean }) {
  if (venues.length < 2) return null;
  return (
    <Picks
      name="venue"
      label={m.filters.venue}
      hideLabel={hideLabel}
      value={choice.venueId}
      onPick={(id) => onChange({ ...choice, venueId: id === undefined ? undefined : Number(id) })}
      picks={[
        { id: EVERY, label: m.filters.allVenues, colour: HUE_COLOUR.place, face: iconFace(MapPin) },
        ...venues.map((venue) => ({
          id: String(venue.id),
          label: venue.name,
          colour: HUE_COLOUR.place,
          face: iconFace(MapPin),
        })),
      ]}
    />
  );
}

function ClearButton({ choice, onChange }: Pick<FilterProps, "choice" | "onChange">) {
  const isOn = isNarrowed(choice);
  return (
    <button
      type="button"
      disabled={!isOn}
      aria-hidden={!isOn}
      onClick={() => onChange(NO_CHOICE)}
      className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted outline-none transition-[opacity,scale,background-color,color] duration-(--tt-dur-2) ease-(--tt-ease) hover:bg-[var(--tt-hover)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] pointer-coarse:h-11 ${isOn ? "" : "pointer-events-none scale-90 opacity-0"}`}
    >
      <X aria-hidden size={15} />
      {m.filters.clear}
    </button>
  );
}

/** HIS-03 on a wide screen: every way to narrow the list in view beside it, one press each. */
export function FilterPanel(props: FilterProps) {
  return (
    <section
      aria-label={m.filters.label}
      {...{ [SCROLLS]: "" }}
      className="grid max-h-[calc(100svh-2rem)] animate-tt-card-in gap-6 overflow-y-auto overscroll-contain tt-surface p-5 [scrollbar-width:thin] [animation-delay:80ms]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <span aria-hidden className="tt-tile size-8 rounded-lg tt-hue-plain">
            <SlidersHorizontal size={16} />
          </span>
          {m.filters.label}
        </h2>
        <ClearButton {...props} />
      </div>
      <PersonPicks {...props} />
      <div className="grid">
        <KindPicks {...props} />
        <ActionPicks {...props} />
      </div>
      <VenuePicks {...props} />
    </section>
  );
}

type ChipProps = {
  label: string;
  colour: string;
  face: ReactNode;
  value: string;
  isOn: boolean;
  onClear: () => void;
  children: (close: () => void) => ReactNode;
};

/** One filter as a chip saying what it holds; pressing it opens its pills. */
function FilterChip({ label, colour, face, value, isOn, onClear, children }: ChipProps) {
  const [isOpen, setOpen] = useState(false);
  return (
    <div
      className={`inline-flex min-w-0 shrink-0 items-center rounded-full border transition-[background-color,border-color] duration-(--tt-dur-2) ${isOn ? "border-[color-mix(in_oklab,var(--tt-hue)_50%,transparent)] bg-[color-mix(in_oklab,var(--tt-hue)_11%,var(--tt-panel))]" : "border-[var(--tt-line)] bg-[var(--tt-panel)]/85"}`}
      style={hueOf(colour)}
    >
      <Popover isOpen={isOpen} onOpenChange={setOpen}>
        <Popover.Trigger
          aria-label={`${label}: ${value}`}
          className="group inline-flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-full ps-1 pe-3 text-sm font-medium outline-none transition-[background-color,scale] duration-(--tt-dur-2) hover:bg-[color-mix(in_oklab,var(--tt-hue)_8%,transparent)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] pointer-coarse:h-11"
        >
          {face}
          <span className="max-w-[11rem] truncate">{value}</span>
          <ChevronDown
            aria-hidden
            size={15}
            className={`shrink-0 text-muted transition-transform duration-(--tt-dur-2) ${isOpen ? "rotate-180" : ""}`}
          />
        </Popover.Trigger>
        <Popover.Content placement="bottom start" className="w-[min(26rem,calc(100vw-2rem))] p-0">
          <Popover.Dialog aria-label={label} className="max-h-[70svh] overflow-y-auto p-4">
            {children(() => setOpen(false))}
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      {isOn && (
        <button
          type="button"
          aria-label={m.filters.clearOne(label)}
          onClick={onClear}
          className="me-1 grid size-8 shrink-0 animate-tt-pop cursor-pointer place-items-center rounded-full text-muted outline-none transition-[background-color,color,scale] duration-(--tt-dur-1) hover:bg-[color-mix(in_oklab,var(--tt-hue)_16%,transparent)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-90 pointer-coarse:size-10"
        >
          <X aria-hidden size={15} />
        </button>
      )}
    </div>
  );
}

const chipFace = (Icon: LucideIcon, isOn: boolean) => (
  <span
    aria-hidden
    className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-(--tt-dur-2) ${isOn ? "bg-[var(--tt-hue)] text-white" : "bg-[color-mix(in_oklab,var(--tt-hue)_14%,var(--tt-panel))] text-[var(--tt-hue)]"}`}
  >
    <Icon size={15} strokeWidth={2.25} />
  </span>
);

/** HIS-03 on a narrower screen: a chip per filter saying what it holds, each opening its pills. */
export function FilterChips(props: FilterProps) {
  const { choice, onChange, staff, venues } = props;
  const change = (part: Partial<HistoryChoice>) => onChange({ ...choice, ...part });
  const person = staff?.find((one) => one.userId === choice.userId);
  const venue = venues.find((one) => one.id === choice.venueId);
  const kind = choice.subjectType ? SUBJECT_LOOK[choice.subjectType] : undefined;
  return (
    <div role="group" aria-label={m.filters.label} className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {staff !== null && (
          <FilterChip
            label={m.filters.person}
            colour={HUE_COLOUR.people}
            face={
              person?.name ? (
                <Avatar name={person.name} size={32} />
              ) : (
                chipFace(person ? User : Users, !!person)
              )
            }
            value={person ? nameOf(person) : m.filters.everyone}
            isOn={!!person}
            onClear={() => change({ userId: undefined })}
          >
            {(close) => (
              <PersonPicks
                {...props}
                hideLabel
                onChange={(next) => {
                  onChange(next);
                  close();
                }}
              />
            )}
          </FilterChip>
        )}
        <FilterChip
          label={m.filters.kind}
          colour={kind ? HUE_COLOUR[kind.hue] : HUE_COLOUR.plain}
          face={chipFace(kind?.icon ?? Shapes, !!kind)}
          value={choice.subjectType ? m.subjects[choice.subjectType] : m.filters.everything}
          isOn={!!choice.subjectType}
          onClear={() => change({ subjectType: undefined, action: undefined })}
        >
          {(close) => (
            <KindPicks
              {...props}
              hideLabel
              onChange={(next) => {
                onChange(next);
                close();
              }}
            />
          )}
        </FilterChip>
        {venues.length > 1 && (
          <FilterChip
            label={m.filters.venue}
            colour={HUE_COLOUR.place}
            face={chipFace(MapPin, !!venue)}
            value={venue?.name ?? m.filters.allVenues}
            isOn={!!venue}
            onClear={() => change({ venueId: undefined })}
          >
            {(close) => (
              <VenuePicks
                {...props}
                hideLabel
                onChange={(next) => {
                  onChange(next);
                  close();
                }}
              />
            )}
          </FilterChip>
        )}
        <ClearButton {...props} />
      </div>
      <ActionPicks {...props} hideLabel isRow />
    </div>
  );
}

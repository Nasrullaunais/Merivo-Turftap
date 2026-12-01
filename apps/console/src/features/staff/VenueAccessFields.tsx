import { Skeleton } from "@heroui/react";
import type { Venue } from "@turftap/contract/client";
import { Check, Layers, MapPin } from "lucide-react";
import { Checkbox, CheckboxGroup, FieldError, Label } from "react-aria-components";

import { HUE_CLASS, sweepIndex } from "../../components/look";
import m from "../../i18n/en/staff";
import type { VenueAccess } from "./venueAccess";

const ROW =
  "group relative flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] p-2.5 pe-3 text-start outline-none select-none transition-[translate,background-color,border-color,box-shadow,scale] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--tt-hue)_40%,transparent)] hover:shadow-[var(--tt-shadow-card)] active:translate-y-0 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-focus data-focus-visible:ring-2 data-focus-visible:ring-focus aria-pressed:border-accent aria-pressed:bg-accent-soft data-selected:border-accent data-selected:bg-accent-soft data-pressed:scale-[0.985]";

type Props = {
  value: VenueAccess;
  onChange: (value: VenueAccess) => void;
  /** Undefined while they load. */
  venues: Venue[] | undefined;
  /** Shows "Pick at least one venue" when none is picked. */
  isInvalid?: boolean;
  /** Two columns of venues where there is room, as in the add window. */
  isWide?: boolean;
};

/** SIG-06: every venue in one press, or only the ones picked; picking one leaves "All venues". */
export function VenueAccessFields({
  value,
  onChange,
  venues,
  isInvalid = false,
  isWide = false,
}: Props) {
  // Turned-off venues are left out, unless the person still has one.
  const choices = venues?.filter((venue) => venue.active || value.venueIds.includes(venue.id));
  const activeCount = venues?.filter((venue) => venue.active).length ?? 0;
  return (
    <div className="grid gap-4">
      <button
        type="button"
        aria-pressed={value.allVenues}
        onClick={() => onChange({ allVenues: true, venueIds: [] })}
        className={`${ROW} ${HUE_CLASS.place} p-3`}
      >
        <span
          aria-hidden
          className="size-11 tt-tile-solid transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6"
        >
          <Layers size={20} />
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">{m.allVenues}</span>
          {venues && (
            <span className="text-sm text-muted">{m.flow.everyVenueNow(activeCount)}</span>
          )}
        </span>
        <Tick />
      </button>
      <CheckboxGroup
        aria-label={m.venuesLabel}
        value={value.venueIds.map(String)}
        onChange={(ids) => onChange({ allVenues: false, venueIds: ids.map(Number) })}
        isInvalid={isInvalid && !value.allVenues && value.venueIds.length === 0}
        className="grid gap-2"
      >
        <Label className="flex items-center gap-3 text-sm font-medium text-muted">
          {m.flow.orSome}
          <span aria-hidden className="h-px flex-1 bg-[var(--tt-line)]" />
        </Label>
        {!choices ? (
          <div role="status" aria-label={m.loading} className="grid gap-2">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-14 rounded-2xl" />
          </div>
        ) : (
          <div
            className={`grid gap-2 tt-sweep ${isWide ? "grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))]" : ""}`}
          >
            {choices.map((venue, index) => (
              <Checkbox
                key={venue.id}
                value={String(venue.id)}
                style={sweepIndex(index)}
                className={`${ROW} ${HUE_CLASS.place}`}
              >
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--tt-hue)_13%,var(--tt-panel))] text-[var(--tt-hue)] transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6"
                >
                  <MapPin size={17} />
                </span>
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-semibold">{venue.name}</span>
                  <span className="truncate text-xs text-muted">{venue.address}</span>
                </span>
                <Tick />
              </Checkbox>
            ))}
          </div>
        )}
        <FieldError className="animate-tt-rise text-sm text-danger">{m.venuesMissing}</FieldError>
      </CheckboxGroup>
    </div>
  );
}

/** An empty ring that fills teal with a tick when its row is picked. */
function Tick() {
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-[var(--tt-line-strong)] text-transparent transition-[background-color,border-color,color,scale] duration-(--tt-dur-2) ease-(--tt-ease-pop) group-aria-pressed:scale-110 group-aria-pressed:border-accent group-aria-pressed:bg-accent group-aria-pressed:text-accent-foreground group-data-selected:scale-110 group-data-selected:border-accent group-data-selected:bg-accent group-data-selected:text-accent-foreground"
    >
      <Check size={14} strokeWidth={3.5} />
    </span>
  );
}

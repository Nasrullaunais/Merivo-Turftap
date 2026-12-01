import { Kbd, Tooltip } from "@heroui/react";
import type { Resource, Venue } from "@turftap/contract/client";
import { MapPin } from "lucide-react";
import { Focusable } from "react-aria-components";

import { Collapse } from "../../components/Collapse";
import { TrackPills } from "../../components/Pills";
import { TYPE_ICONS } from "../../components/resourceLook";
import m from "../../i18n/en/calendar";
import type { CalendarView } from "./calendarGrid";

type Props = {
  venues: Venue[];
  venue: Venue;
  onVenueChange: (id: number) => void;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  resources: Resource[];
  resourceId: number | undefined;
  onResourceChange: (id: number) => void;
};

const VIEWS = ["day", "week"] as const;

/** Where to look: the venue as one row of pills, Day or Week, and in a week the resource. */
export function CalendarToolbar(props: Props) {
  const { view, venues, venue } = props;
  return (
    <div className="grid grid-cols-1">
      <div className="flex flex-wrap items-center gap-3">
        {venues.length > 1 ? (
          <TrackPills
            name="calendarVenue"
            label={m.venueLabel}
            value={String(venue.id)}
            onChange={(id) => props.onVenueChange(Number(id))}
            choices={venues.map((each) => ({
              value: String(each.id),
              label: each.name,
              icon: MapPin,
            }))}
          />
        ) : (
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <MapPin aria-hidden size={16} className="text-[var(--tt-hue-place)]" />
            {venue.name}
          </p>
        )}
        <ViewSwitch view={view} onViewChange={props.onViewChange} />
      </div>
      <Collapse isOpen={view === "week" && props.resources.length > 1}>
        <div className="pt-3">
          <TrackPills
            name="calendarResource"
            label={m.resourceLabel}
            value={String(props.resourceId ?? "")}
            onChange={(id) => props.onResourceChange(Number(id))}
            choices={props.resources.map((resource) => ({
              value: String(resource.id),
              label: resource.name,
              icon: TYPE_ICONS[resource.type],
            }))}
          />
        </div>
      </Collapse>
    </div>
  );
}

function ViewSwitch({
  view,
  onViewChange,
}: {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
}) {
  return (
    <div
      role="group"
      aria-label={m.viewLabel}
      className="relative ms-auto grid grid-cols-2 rounded-full border border-[var(--tt-line)] bg-[var(--tt-field)] p-1"
    >
      <span
        aria-hidden
        className={`absolute inset-y-1 start-1 w-[calc(50%-4px)] rounded-full bg-accent shadow-[0_6px_14px_-6px_var(--accent)] transition-transform duration-(--tt-dur-3) ease-(--tt-ease) ${view === "week" ? "translate-x-full" : ""}`}
      />
      {VIEWS.map((choice) => (
        <Tooltip key={choice} delay={500}>
          <Focusable>
            <button
              type="button"
              aria-pressed={view === choice}
              onClick={() => onViewChange(choice)}
              className="relative h-8 min-w-20 cursor-pointer rounded-full px-4 text-sm font-medium text-muted outline-none transition-colors duration-(--tt-dur-3) hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus aria-pressed:text-accent-foreground"
            >
              {m[choice]}
            </button>
          </Focusable>
          <Tooltip.Content placement="bottom">
            <Kbd>{m.keys[choice]}</Kbd>
          </Tooltip.Content>
        </Tooltip>
      ))}
    </div>
  );
}

import type { Venue } from "@turftap/contract/client";
import { Layers, MapPin } from "lucide-react";
import { Label, Radio, RadioGroup } from "react-aria-components";

import m from "../../i18n/en/today";

const ALL = "all";

const CHOICE =
  "inline-flex shrink-0 whitespace-nowrap h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium text-muted outline-none select-none transition-[background-color,color,box-shadow,scale] duration-(--tt-dur-2) ease-(--tt-ease) hover:bg-[var(--tt-hover)] hover:text-foreground data-pressed:scale-[0.97] data-focus-visible:ring-2 data-focus-visible:ring-focus data-selected:bg-accent data-selected:text-accent-foreground data-selected:shadow-[0_6px_14px_-6px_var(--accent)]";

type Props = {
  venues: Venue[];
  picked: Venue | undefined;
  onPick: (venueId: number | undefined) => void;
};

/** Narrows Today to one venue; only for people who work at more than one. */
export function VenuePills({ venues, picked, onPick }: Props) {
  if (venues.length < 2) return null;
  const choices = [
    { value: ALL, label: m.allVenues, icon: Layers },
    ...venues.map((venue) => ({ value: String(venue.id), label: venue.name, icon: MapPin })),
  ];
  return (
    <RadioGroup
      name="todayVenue"
      orientation="horizontal"
      value={picked ? String(picked.id) : ALL}
      onChange={(value) => onPick(value === ALL ? undefined : Number(value))}
    >
      <Label className="sr-only">{m.venueLabel}</Label>
      <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)]/80 p-1 [scrollbar-width:none] backdrop-blur-sm">
        {choices.map(({ value, label, icon: Icon }) => (
          <Radio key={value} value={value} className={CHOICE}>
            <Icon aria-hidden size={15} />
            {label}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}

import { Button, Label, ListBox, Select } from "@heroui/react";
import {
  HISTORY_ACTIONS,
  HISTORY_SUBJECT_TYPES,
  type HistoryAction,
  type HistorySubjectType,
  phoneShown,
} from "@turftap/contract";
import type { Staff, Venue } from "@turftap/contract/client";
import { type LucideIcon, MapPin, Shapes, User, X, Zap } from "lucide-react";

import { Collapse } from "../../components/Collapse";
import { ChoicePills } from "../../components/Pills";
import m from "../../i18n/en/history";
import { type HistoryChoice, NO_CHOICE, type Period } from "./useHistoryList";

const PERIODS: Period[] = ["today", "week", "month", "all"];
const EVERY = "every";

type Props = {
  choice: HistoryChoice;
  onChange: (choice: HistoryChoice) => void;
  staff: Staff[];
  venues: Venue[];
};

const actionsOf = (subject: HistorySubjectType) =>
  HISTORY_ACTIONS[subject].map((what) => `${subject}.${what}` as HistoryAction);

/** HIS-03: narrow the tenant's History by when, who, what and where. */
export function HistoryFilters({ choice, onChange, staff, venues }: Props) {
  const change = (part: Partial<HistoryChoice>) => onChange({ ...choice, ...part });
  const isNarrowed = JSON.stringify(choice) !== JSON.stringify(NO_CHOICE);
  return (
    <section aria-label={m.filters.label} className="grid gap-5 tt-panel p-4">
      <ChoicePills
        name="period"
        label={m.filters.when}
        value={choice.period}
        onChange={(period) => change({ period })}
        choices={PERIODS.map((period) => ({ value: period, label: m.filters.periods[period] }))}
      />
      <FilterSelect
        label={m.filters.person}
        icon={User}
        every={m.filters.everyone}
        value={choice.userId}
        onChange={(userId) => change({ userId: userId === undefined ? undefined : Number(userId) })}
        options={staff.map((person) => ({
          id: person.userId,
          label: person.name ?? phoneShown(person.phone),
        }))}
      />
      <div className="grid">
        <FilterSelect
          label={m.filters.kind}
          icon={Shapes}
          every={m.filters.everything}
          value={choice.subjectType}
          onChange={(subjectType) =>
            change({
              subjectType: subjectType as HistorySubjectType | undefined,
              action: undefined,
            })
          }
          options={HISTORY_SUBJECT_TYPES.map((subject) => ({
            id: subject,
            label: m.subjects[subject],
          }))}
        />
        <Collapse isOpen={choice.subjectType !== undefined}>
          <div className="pt-4">
            <FilterSelect
              key={choice.subjectType}
              label={m.filters.action}
              icon={Zap}
              every={m.filters.anyAction}
              value={choice.action}
              onChange={(action) => change({ action: action as HistoryAction | undefined })}
              options={(choice.subjectType ? actionsOf(choice.subjectType) : []).map((action) => ({
                id: action,
                label: m.actions[action],
              }))}
            />
          </div>
        </Collapse>
      </div>
      {venues.length > 1 && (
        <FilterSelect
          label={m.filters.venue}
          icon={MapPin}
          every={m.filters.allVenues}
          value={choice.venueId}
          onChange={(venueId) =>
            change({ venueId: venueId === undefined ? undefined : Number(venueId) })
          }
          options={venues.map((venue) => ({ id: venue.id, label: venue.name }))}
        />
      )}
      <div
        className={`transition-opacity duration-(--tt-dur-2) ${isNarrowed ? "" : "invisible opacity-0"}`}
      >
        <Button variant="ghost" onPress={() => onChange(NO_CHOICE)} isDisabled={!isNarrowed}>
          <X aria-hidden size={16} />
          {m.filters.clear}
        </Button>
      </div>
    </section>
  );
}

type SelectProps<Id extends string | number> = {
  label: string;
  icon: LucideIcon;
  every: string;
  value: Id | undefined;
  onChange: (value: string | undefined) => void;
  options: { id: Id; label: string }[];
};

/** One filter: "every" first, so clearing it is one more pick, not a hidden button. */
function FilterSelect<Id extends string | number>(props: SelectProps<Id>) {
  const { icon: Icon } = props;
  return (
    <Select
      value={props.value === undefined ? EVERY : String(props.value)}
      onChange={(picked) => props.onChange(picked === EVERY ? undefined : String(picked))}
    >
      <Label>{props.label}</Label>
      <Select.Trigger className="gap-2">
        <Icon aria-hidden size={16} className="shrink-0 text-muted" />
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {[{ id: EVERY, label: props.every }, ...props.options].map((option) => (
            <ListBox.Item key={option.id} id={String(option.id)} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { MAX_PLAN_LENGTH, PLAN_LENGTH_UNITS, type PlanLengthUnit } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { lkr } from "@turftap/ui";
import { MapPin } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { LoadingButton } from "../../components/LoadingButton";
import { ChoicePills } from "../../components/Pills";
import { PriceField } from "../../components/PriceField";
import m from "../../i18n/en/membershipPlans";
import { useAddMembershipPlan } from "./useChangeMembershipPlans";

const WHOLE_NUMBER = /^[1-9]\d*$/;
const OTHER = "other";

/** The lengths gyms sell most, one press each; anything else goes through Other. */
const READY_LENGTHS: { count: number; unit: PlanLengthUnit }[] = [
  { count: 1, unit: "DAYS" },
  { count: 1, unit: "MONTHS" },
  { count: 3, unit: "MONTHS" },
  { count: 6, unit: "MONTHS" },
  { count: 12, unit: "MONTHS" },
];
const keyOf = (count: number | string, unit: PlanLengthUnit) => `${count}-${unit}`;
const DEFAULT_LENGTH = keyOf(1, "MONTHS");

type Props = {
  venues: Pick<Venue, "id" | "name">[];
  venueId: number;
  onAdded: () => void;
};

/** MEM-01. A ready length fills in a name to keep or change; only the price needs typing. */
export function AddPlanForm({ venues, venueId: firstVenueId, onAdded }: Props) {
  const addPlan = useAddMembershipPlan();
  const [venueId, setVenueId] = useState(firstVenueId);
  const [ready, setReady] = useState(DEFAULT_LENGTH);
  const [otherCount, setOtherCount] = useState("10");
  const [otherUnit, setOtherUnit] = useState<PlanLengthUnit>("DAYS");
  const [typedName, setTypedName] = useState<string>();
  const [rupees, setRupees] = useState("");

  const picked = READY_LENGTHS.find((length) => keyOf(length.count, length.unit) === ready);
  const lengthUnit = picked?.unit ?? otherUnit;
  const lengthCount = picked ? String(picked.count) : otherCount;
  const longest = MAX_PLAN_LENGTH[lengthUnit];
  const isWhole = WHOLE_NUMBER.test(lengthCount) && Number(lengthCount) <= longest;
  const suggested = isWhole ? m.suggestedName(Number(lengthCount), lengthUnit) : "";
  const name = typedName ?? suggested;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addPlan.mutate(
      {
        body: {
          venueId,
          name,
          lengthCount: Number(lengthCount),
          lengthUnit,
          price: lkr(Number(rupees)),
        },
      },
      { onSuccess: onAdded },
    );
  };

  return (
    <Form className="grid gap-5" onSubmit={submit}>
      {venues.length > 1 && (
        <ChoicePills
          name="venueId"
          label={m.venueLabel}
          value={String(venueId)}
          onChange={(value) => setVenueId(Number(value))}
          choices={venues.map((venue) => ({
            value: String(venue.id),
            label: venue.name,
            icon: MapPin,
          }))}
        />
      )}
      <div className="grid">
        <ChoicePills
          name="length"
          label={m.lengthLabel}
          value={ready}
          onChange={setReady}
          choices={[
            ...READY_LENGTHS.map(({ count, unit }) => ({
              value: keyOf(count, unit),
              label: m.length(count, unit),
            })),
            { value: OTHER, label: m.otherLength },
          ]}
        />
        <Collapse isOpen={ready === OTHER}>
          <div className="flex flex-wrap items-start gap-3 pt-3">
            <TextField
              name="lengthCount"
              type="number"
              isRequired={ready === OTHER}
              aria-label={m.lengthLabel}
              value={otherCount}
              onChange={setOtherCount}
              validate={() => (isWhole ? null : m.lengthInvalid(longest, lengthUnit))}
              className="w-24"
            >
              <Input min={1} max={longest} step={1} />
              <FieldError />
            </TextField>
            <ChoicePills
              name="lengthUnit"
              label={m.unitLabel}
              value={otherUnit}
              onChange={setOtherUnit}
              choices={PLAN_LENGTH_UNITS.map((unit) => ({ value: unit, label: m.units[unit] }))}
              hideLabel
            />
          </div>
        </Collapse>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" isRequired value={name} onChange={setTypedName}>
          <Label>{m.nameLabel}</Label>
          <div className="relative">
            <Input className="w-full" />
            {typedName === undefined && (
              <span
                key={suggested}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[inherit] tt-flash tt-hue-membership"
              />
            )}
          </div>
          <FieldError />
        </TextField>
        <PriceField label={m.priceLabel} value={rupees} onChange={setRupees} />
      </div>
      <LoadingButton type="submit" isPending={addPlan.isPending} className="justify-self-start">
        {m.submit}
      </LoadingButton>
    </Form>
  );
}

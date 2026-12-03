import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import {
  DEFAULT_LONGEST_ONLINE_MINUTES,
  DEFAULT_START_INTERVAL_MINUTES,
  RESOURCE_MINUTES,
  RESOURCE_TYPES,
  type ResourceType,
} from "@turftap/contract";
import type { Resource } from "@turftap/contract/client";
import { formatMoney, lkr } from "@turftap/ui";
import { CopyPlus } from "lucide-react";
import { type FormEvent, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { ChoicePills } from "../../components/Pills";
import { PriceField } from "../../components/PriceField";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonRows } from "../../components/SkeletonRows";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import m from "../../i18n/en/resources";
import { LongestOnlineTrack } from "./LongestOnlineTrack";
import { nextName } from "./nextName";
import { useAddResource } from "./useChangeResources";
import { useResources } from "./useResources";

type Minutes = (typeof RESOURCE_MINUTES)[number];
type Step = "type" | "details";

const DEFAULT_SLOT_MINUTES: Minutes = 60;
const CENTS_PER_RUPEE = 100;
const LIKE_SHOWN = 3;

type Details = {
  name: string;
  slotMinutes: Minutes;
  startIntervalMinutes: Minutes;
  longestOnlineMinutes: number;
  rupees: string;
};

/** The most whole slots that fit in what was picked, and never less than one slot. */
const fitLongest = (minutes: number, slotMinutes: number) =>
  Math.max(slotMinutes, Math.floor(minutes / slotMinutes) * slotMinutes);

/** A new resource takes its settings from the latest one of its type, so most adds are two presses. */
function detailsFor(type: ResourceType, resources: Resource[], like?: Resource): Details {
  const sameType = resources.filter((resource) => resource.type === type);
  const model = like ?? sameType.at(-1);
  return {
    name: nextName(
      sameType.map((resource) => resource.name),
      m.baseNames[type],
    ),
    slotMinutes: (model?.slotMinutes as Minutes | undefined) ?? DEFAULT_SLOT_MINUTES,
    startIntervalMinutes:
      (model?.startIntervalMinutes as Minutes | undefined) ?? DEFAULT_START_INTERVAL_MINUTES,
    longestOnlineMinutes: model?.longestOnlineMinutes ?? DEFAULT_LONGEST_ONLINE_MINUTES[type],
    rupees: model ? String(model.price.amount / CENTS_PER_RUPEE) : "",
  };
}

type Props = { venueId: number; onAdded: () => void };

/** VEN-04: pick what it is, then check what's filled in from the resources already there. */
export function AddResourceFlow({ venueId, onAdded }: Props) {
  const { data: resources } = useResources(venueId);
  if (!resources) return <SkeletonRows label={m.loading} rows={2} />;
  return <Flow venueId={venueId} resources={resources} onAdded={onAdded} />;
}

/** The newest resource of each way of setting one up (slot, start interval, price), newest first. */
function setUpsOf(resources: Resource[]) {
  const seen = new Set<string>();
  return [...resources]
    .reverse()
    .filter((resource) => {
      const setUp = `${resource.slotMinutes}/${resource.startIntervalMinutes}/${resource.longestOnlineMinutes}/${resource.price.amount}`;
      if (seen.has(setUp)) return false;
      seen.add(setUp);
      return true;
    })
    .slice(0, LIKE_SHOWN);
}

function Flow({ venueId, resources, onAdded }: Props & { resources: Resource[] }) {
  const addResource = useAddResource();
  const [step, setStep] = useState<Step>("type");
  const [type, setType] = useState<ResourceType>();
  const [details, setDetails] = useState<Details>();
  const [like, setLike] = useState<number>();
  // Bumped when a resource is copied, so the fields flash with what was filled in.
  const [filled, setFilled] = useState(0);

  const pickType = (picked: ResourceType) => {
    if (picked !== type) {
      setType(picked);
      setDetails(detailsFor(picked, resources));
      setLike(undefined);
    }
    setStep("details");
  };
  const copy = (resource: Resource) => {
    setDetails((current) => ({
      ...detailsFor(resource.type, resources, resource),
      name: current!.name,
    }));
    setLike(resource.id);
    setFilled((count) => count + 1);
  };
  const change = (fields: Partial<Details>) =>
    setDetails((current) => ({ ...current!, ...fields }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!type || !details) return;
    addResource.mutate(
      {
        body: {
          venueId,
          name: details.name,
          type,
          slotMinutes: details.slotMinutes,
          startIntervalMinutes: details.startIntervalMinutes,
          longestOnlineMinutes: details.longestOnlineMinutes,
          price: lkr(Number(details.rupees)),
        },
      },
      { onSuccess: onAdded },
    );
  };

  const steps: FlowStep<Step>[] = [
    {
      key: "type",
      title: m.flow.steps.type,
      answer: type ? { id: type, icon: TYPE_ICONS[type], label: m.types[type] } : undefined,
      body: () => <TypeTiles resources={resources} picked={type} onPick={pickType} />,
    },
    {
      key: "details",
      title: m.flow.steps.details,
      body: () => {
        if (!type || !details) return null;
        const sameType = setUpsOf(resources.filter((resource) => resource.type === type));
        // The form starts from the newest; one chip per other way they are set up.
        const picked = like ?? sameType[0]?.id;
        return (
          <Form className="grid gap-5" onSubmit={submit}>
            {sameType.length > 1 && (
              <div role="group" aria-label={m.flow.copyLabel} className="flex flex-wrap gap-1.5">
                {sameType.map((resource) => (
                  <button
                    key={resource.id}
                    type="button"
                    aria-pressed={resource.id === picked}
                    onClick={() => copy(resource)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[var(--tt-line-strong)] px-3 text-xs font-medium text-muted outline-none tt-t1 pointer-coarse:h-11 pointer-coarse:px-4 hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-pressed:border-solid aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground"
                  >
                    <CopyPlus aria-hidden size={14} />
                    {m.flow.like(resource.name)}
                    <span className="tabular-nums opacity-70">{formatMoney(resource.price)}</span>
                  </button>
                ))}
              </div>
            )}
            <TextField
              name="name"
              isRequired
              autoFocus
              value={details.name}
              onChange={(name) => change({ name })}
              onFocus={(event) => (event.target as HTMLInputElement).select()}
            >
              <Label>{m.nameLabel}</Label>
              <Input className="text-lg" />
              <FieldError />
            </TextField>
            <div
              key={filled}
              className={`grid gap-5 rounded-xl ${filled ? "tt-flash tt-hue-place" : ""}`}
            >
              <MinutesChoice
                name="slotMinutes"
                label={m.slotLabel}
                value={details.slotMinutes}
                onChange={(slotMinutes) =>
                  change({
                    slotMinutes,
                    startIntervalMinutes: Math.min(
                      details.startIntervalMinutes,
                      slotMinutes,
                    ) as Minutes,
                    longestOnlineMinutes: fitLongest(details.longestOnlineMinutes, slotMinutes),
                  })
                }
              />
              <MinutesChoice
                name="startIntervalMinutes"
                label={m.intervalLabel}
                description={m.intervalHint}
                value={details.startIntervalMinutes}
                onChange={(startIntervalMinutes) => change({ startIntervalMinutes })}
                longest={details.slotMinutes}
              />
              <LongestOnlineTrack
                slotMinutes={details.slotMinutes}
                value={details.longestOnlineMinutes}
                onChange={(longestOnlineMinutes) => change({ longestOnlineMinutes })}
              />
              <div className="sm:w-64">
                <PriceField
                  label={m.priceLabel}
                  value={details.rupees}
                  onChange={(rupees) => change({ rupees })}
                />
              </div>
            </div>
            <LoadingButton
              type="submit"
              isPending={addResource.isPending}
              className="justify-self-start"
            >
              {m.submit}
            </LoadingButton>
          </Form>
        );
      },
    },
  ];

  return (
    <StepFlow
      steps={steps}
      current={step}
      onGo={setStep}
      answersLabel={m.flow.answers}
      changeLabel={m.flow.change}
    />
  );
}

function TypeTiles({
  resources,
  picked,
  onPick,
}: {
  resources: Resource[];
  picked: ResourceType | undefined;
  onPick: (type: ResourceType) => void;
}) {
  return (
    <div className="grid gap-2 tt-sweep sm:grid-cols-3">
      {RESOURCE_TYPES.map((type, index) => {
        const Icon = TYPE_ICONS[type];
        const count = resources.filter((resource) => resource.type === type).length;
        return (
          <button
            key={type}
            type="button"
            style={sweepIndex(index)}
            aria-pressed={type === picked}
            onClick={() => onPick(type)}
            className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] p-3.5 text-start font-medium outline-none tt-t1 tt-hue-place hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] aria-pressed:border-accent aria-pressed:bg-accent-soft sm:flex-col sm:items-start sm:p-4"
          >
            <span className="size-11 tt-tile-solid transition-transform duration-(--tt-dur-2) group-hover:scale-110 group-hover:-rotate-3">
              <Icon aria-hidden size={21} />
            </span>
            <span className="grid gap-0.5">
              {m.types[type]}
              {count > 0 && (
                <span className="text-xs font-normal text-muted">{m.flow.here(count)}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function MinutesChoice({
  name,
  label,
  description,
  value,
  onChange,
  longest,
}: {
  name: string;
  label: string;
  description?: string;
  value: Minutes;
  onChange: (minutes: Minutes) => void;
  longest?: Minutes;
}) {
  return (
    <ChoicePills
      name={name}
      label={label}
      description={description}
      value={String(value)}
      onChange={(picked) => onChange(Number(picked) as Minutes)}
      choices={RESOURCE_MINUTES.map((minutes) => ({
        value: String(minutes),
        label: m.minutes(minutes),
        isDisabled: longest !== undefined && minutes > longest,
      }))}
    />
  );
}

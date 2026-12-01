import { Description, FieldError, Label } from "@heroui/react";
import type { LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { Radio, RadioGroup } from "react-aria-components";

import { scrollIntoRow, useScrollEdges } from "./useScrollEdges";

/** 36px tall, 44px on touch screens (console-design.md §8). */
export const PILL =
  "inline-flex h-9 pointer-coarse:h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium outline-none select-none tt-t1 border-[var(--tt-line)] bg-[var(--tt-field)] hover:bg-[var(--tt-hover)] data-selected:border-accent data-selected:bg-accent-soft data-selected:text-accent-soft-foreground data-focus-visible:ring-2 data-focus-visible:ring-focus data-focus-visible:ring-offset-1 data-disabled:cursor-not-allowed data-disabled:opacity-40 data-pressed:scale-[0.98]";

type Choice<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
  isDisabled?: boolean;
};

type ChoiceProps<T extends string> = {
  name: string;
  label: string;
  description?: string;
  value: T;
  onChange: (value: T) => void;
  choices: Choice<T>[];
  /** For a group whose name is already shown beside it, such as a length's unit. */
  hideLabel?: boolean;
  /** The message when nothing is picked; `value` is then "" until a pick. */
  required?: string;
};

/** Pick one of a handful, all in view (console-design.md §9 "Form"). */
export function ChoicePills<T extends string>({ required, ...props }: ChoiceProps<T>) {
  return (
    <RadioGroup
      name={props.name}
      orientation="horizontal"
      isRequired={!!required}
      value={props.value === "" ? null : props.value}
      onChange={(value) => props.onChange(value as T)}
      className="grid gap-2"
    >
      <Label className={props.hideLabel ? "sr-only" : undefined}>{props.label}</Label>
      {props.description && <Description>{props.description}</Description>}
      <div className="flex flex-wrap gap-2">
        {props.choices.map(({ value, label, icon: Icon, isDisabled }) => (
          <Radio key={value} value={value} isDisabled={isDisabled} className={PILL}>
            {Icon && <Icon aria-hidden size={16} />}
            {label}
          </Radio>
        ))}
      </div>
      {required && <FieldError>{required}</FieldError>}
    </RadioGroup>
  );
}

export const TRACK_PILL =
  "inline-flex shrink-0 whitespace-nowrap h-9 pointer-coarse:h-11 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium text-muted outline-none select-none transition-[background-color,color,box-shadow,scale] duration-(--tt-dur-2) ease-(--tt-ease) hover:bg-[var(--tt-hover)] hover:text-foreground data-pressed:scale-[0.97] data-focus-visible:ring-2 data-focus-visible:ring-focus data-selected:bg-accent data-selected:text-accent-foreground data-selected:shadow-[0_6px_14px_-6px_var(--accent)]";

/** Pick where to look, such as a venue: one row in a rounded track that scrolls sideways on a phone. */
export function TrackPills<T extends string>(props: Omit<ChoiceProps<T>, "description">) {
  const { ref, style } = useScrollEdges<HTMLDivElement>();
  useEffect(() => {
    scrollIntoRow(ref.current, ref.current?.querySelector("[data-selected]"));
  }, [ref, props.value]);
  return (
    <RadioGroup
      name={props.name}
      orientation="horizontal"
      value={props.value}
      onChange={(value) => props.onChange(value as T)}
      className="min-w-0"
    >
      <Label className="sr-only">{props.label}</Label>
      <div
        ref={ref}
        style={style}
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)]/80 p-1 [scrollbar-width:none] backdrop-blur-sm"
      >
        {props.choices.map(({ value, label, icon: Icon, isDisabled }) => (
          <Radio key={value} value={value} isDisabled={isDisabled} className={TRACK_PILL}>
            {Icon && <Icon aria-hidden size={15} />}
            {label}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}

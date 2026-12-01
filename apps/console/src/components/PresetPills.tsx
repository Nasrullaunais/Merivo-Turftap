import { FieldError, Input, Label, TextField } from "@heroui/react";
import { Radio, RadioGroup } from "react-aria-components";
import { useState } from "react";

import { PILL } from "./Pills";

type Props = {
  name: string;
  label: string;
  /** The usual values, one press each. */
  presets: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  /** The last pill, which unfolds a field for any other value. */
  otherLabel: string;
  /** The field's own label, with its unit: "Payment Time Limit (minutes)". */
  fieldLabel: string;
  validate: (value: string) => string | null;
  inputMode?: "numeric" | "text";
  /** Shown under the pills, for a form that works out its own errors (nothing picked yet). */
  error?: string;
};

const OTHER = "\u0000other";

/** Pick a usual value in one press, or "Other" to type one: typing only when it's really needed. */
export function PresetPills(props: Props) {
  const isPreset = props.presets.some((preset) => preset.value === props.value);
  const [isOther, setOther] = useState(!isPreset && props.value !== "");
  // Focus moves to the field only when someone presses "Other", not when the page opens on it.
  const [wasPicked, setPicked] = useState(false);
  return (
    <div className="grid gap-2">
      <RadioGroup
        name={`${props.name}Choice`}
        orientation="horizontal"
        isInvalid={!!props.error}
        value={isOther ? OTHER : props.value || null}
        onChange={(picked) => {
          setOther(picked === OTHER);
          setPicked(true);
          if (picked !== OTHER) props.onChange(picked);
        }}
        className="grid gap-2"
      >
        <Label>{props.label}</Label>
        <div className="flex flex-wrap gap-1.5">
          {props.presets.map((preset) => (
            <Radio key={preset.value} value={preset.value} className={`${PILL} tabular-nums`}>
              {preset.label}
            </Radio>
          ))}
          <Radio value={OTHER} className={`${PILL} border-dashed`}>
            {props.otherLabel}
          </Radio>
        </div>
        <FieldError>{props.error}</FieldError>
      </RadioGroup>
      {isOther && (
        <TextField
          name={props.name}
          isRequired
          autoFocus={wasPicked}
          value={props.value}
          onChange={props.onChange}
          validate={props.validate}
          className="animate-tt-rise sm:max-w-64"
        >
          <Label>{props.fieldLabel}</Label>
          <Input inputMode={props.inputMode ?? "numeric"} className="tabular-nums" />
          <FieldError />
        </TextField>
      )}
    </div>
  );
}

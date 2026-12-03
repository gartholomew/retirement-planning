import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import { useState } from "react";
import type { Limits } from "@/engine";
import { NumberField } from "@/ui/NumberField";

/**
 * A lever's control: a number field with its unit, and a slider. Its up and down buttons, the arrow keys and the
 * slider move to the next whole step, and stop at the lever's limits. A typed value the planner refuses stays in the
 * field, with its refusal under it, and changes nothing.
 */
export function Lever({
  label,
  helperText,
  format,
  step,
  limits,
  value,
  refusalOf,
  onChange,
}: {
  label: string;
  /** Shown under the field while it holds no refusal. */
  helperText: string;
  /** How the field shows the value, with its unit. */
  format: Intl.NumberFormatOptions;
  step: number;
  limits: Limits;
  value: number;
  /** The planner's refusal of a value, or undefined if it takes it. */
  refusalOf: (value: number) => string | undefined;
  /** Called only with a value the planner takes. */
  onChange: (value: number) => void;
}) {
  const [refused, setRefused] = useState<{
    value: number | null;
    refusal: string;
  } | null>(null);
  const change = (newValue: number | null) => {
    // A blank field holds no number. NaN stands in for it, which the planner refuses as it does any value that isn't one.
    const checkedValue = newValue ?? Number.NaN;
    const refusal = refusalOf(checkedValue);
    setRefused(refusal === undefined ? null : { value: newValue, refusal });
    if (refusal === undefined) onChange(checkedValue);
  };
  const valueFormat = new Intl.NumberFormat("en-CA", format);
  // Shift, Page Up and Page Down move ten whole steps, and Alt only one, where the controls' own defaults would leave a
  // value between steps.
  const largeStep = 10 * step;
  return (
    <Stack role="group" aria-label={label}>
      <NumberField
        label={label}
        value={refused ? refused.value : value}
        onValueChange={change}
        format={format}
        min={limits.min}
        max={limits.max}
        // The planner, not the field, refuses a typed value outside the limits.
        allowOutOfRange
        step={step}
        largeStep={largeStep}
        smallStep={step}
        snapOnStep
        error={refused !== null}
        helperText={refused?.refusal ?? helperText}
      />
      <Slider
        aria-label={label}
        getAriaValueText={(sliderValue) => valueFormat.format(sliderValue)}
        value={value}
        min={limits.min}
        max={limits.max}
        step={step}
        shiftStep={largeStep}
        onChange={(_event, sliderValue) => {
          change(sliderValue);
        }}
        // The thumb overhangs the slider's ends by half its width.
        sx={{ mx: 1, width: "auto" }}
      />
    </Stack>
  );
}

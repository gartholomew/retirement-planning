import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import { useState, type ReactNode } from "react";
import type { Limits, ScenarioRefusalReason } from "@/engine";
import { NumberField } from "@/ui/NumberField";

/**
 * A number field with its unit, and a slider, for a lever or an assumption. Its up and down buttons, the arrow keys and
 * the slider move to the next whole step, and stop at the value's limits. A typed value the planner refuses stays in
 * the field, with its refusal under it, and changes nothing. It goes once another browser tab changes the value.
 */
export function SliderField({
  label,
  helperText,
  format,
  step,
  isNarrow = false,
  limits,
  value,
  refusalReasonOf,
  onChange,
}: {
  label: string;
  /** Shown under the field while it holds no refusal. */
  helperText: ReactNode;
  /** How the field shows the value, with its unit. */
  format: Intl.NumberFormatOptions;
  step: number;
  /** For a two-digit age or number of years, or a calendar year: a narrow field. */
  isNarrow?: boolean;
  limits: Limits;
  value: number;
  /** Why the planner refuses a value, or undefined if it takes it. */
  refusalReasonOf: (value: number) => ScenarioRefusalReason | undefined;
  /** Called only with a value the planner takes. */
  onChange: (value: number) => void;
}) {
  const [refused, setRefused] = useState<{
    value: number | null;
    text: string;
    /** The scenario's value when the typed one was refused. */
    valueWhenRefused: number;
  } | null>(null);
  // Another browser tab can change the value, which then replaces the refused one.
  if (refused && refused.valueWhenRefused !== value) setRefused(null);
  const valueFormat = new Intl.NumberFormat("en-CA", format);
  const change = (newValue: number | null) => {
    // A blank field holds no number. NaN stands in for it, which the planner refuses as it does any value that isn't one.
    const checkedValue = newValue ?? Number.NaN;
    const reason = refusalReasonOf(checkedValue);
    setRefused(
      reason === undefined
        ? null
        : {
            value: newValue,
            text: refusalText(reason, limits, valueFormat),
            valueWhenRefused: value,
          },
    );
    if (reason === undefined) onChange(checkedValue);
  };
  // Shift, Page Up and Page Down move ten whole steps, and Alt only one, where the controls' own defaults would leave a
  // value between steps.
  const largeStep = 10 * step;
  return (
    <Stack role="group" aria-label={label}>
      {/* A grid stretches the field to the box's width. */}
      <Box sx={{ display: "grid", width: isNarrow ? "7.5rem" : undefined }}>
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
          helperText={refused?.text ?? helperText}
        />
      </Box>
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

/** The planner's words for why it refuses the field's value, with any figure in the field's format. */
function refusalText(
  reason: ScenarioRefusalReason,
  { min, max }: Limits,
  valueFormat: Intl.NumberFormat,
): string {
  switch (reason.kind) {
    case "notANumber":
      return "Enter a number";
    case "notWhole":
      return "Enter a whole number";
    // A value refused for its size, such as one below zero or too big to hold, reads as the field's limits, which are
    // what the field needs.
    case "outsideLimits":
    case "notAboveZero":
    case "belowMinimum":
    case "malformed":
      return `From ${valueFormat.format(min)} to ${valueFormat.format(max)}`;
    case "noRetirementDateToSolveFor":
      return "No retirement date to solve for";
    case "retirementDateOnceRetired":
      return "None for someone already retired";
    case "noEmployerShares":
      return "Holds no employer shares";
    case "noMortgage":
      return "Needs a mortgage";
    case "secondPrepaymentInAYear":
      return "One a year";
    case "repeatedId":
      return "Already used";
  }
}

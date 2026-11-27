import Paper from "@mui/material/Paper";
import type { StepProps } from "@/ui/householdSteps/entrySteps";
import { dollarFormat } from "@/ui/householdSteps/householdDraft";
import { NumberField } from "@/ui/NumberField";

/** The household's spending while working. */
export function SpendingStep({ draft, onDraftChange, refusalAt }: StepProps) {
  const refusal = refusalAt("spendingWhileWorking");
  return (
    <Paper variant="outlined" sx={{ p: 2, maxWidth: 560, display: "grid" }}>
      <NumberField
        label="Household spending per year, while working"
        value={draft.spendingWhileWorking}
        onValueChange={(spendingWhileWorking) => {
          onDraftChange({ ...draft, spendingWhileWorking });
        }}
        format={dollarFormat}
        min={0}
        step={1_000}
        error={refusal !== undefined}
        helperText={
          refusal ??
          "Everything but mortgage payments: groceries, property tax, insurance, upkeep, travel. Retirement spending is set later, in each scenario."
        }
      />
    </Paper>
  );
}

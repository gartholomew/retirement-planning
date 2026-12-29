import Paper from "@mui/material/Paper";
import { DollarField } from "@/ui/householdSetup/DollarField";
import type { StepProps } from "@/ui/householdSetup/topicContents";

/** The household's spending while working. */
export function SpendingStep({ draft, onDraftChange, refusalAt }: StepProps) {
  return (
    <Paper variant="outlined" sx={{ p: 2, maxWidth: 560, display: "grid" }}>
      <DollarField
        label="Household spending per year, while working"
        value={draft.spendingWhileWorking}
        onChange={(spendingWhileWorking) => {
          onDraftChange({ ...draft, spendingWhileWorking });
        }}
        refusalText={refusalAt("spendingWhileWorking")}
        helperText="Everything but mortgage payments: groceries, property tax, insurance, upkeep, travel. Retirement spending is set later, in each scenario."
      />
    </Paper>
  );
}

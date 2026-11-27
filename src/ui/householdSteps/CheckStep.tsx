import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { entrySteps, fieldsOf } from "@/ui/householdSteps/entrySteps";
import {
  personLabel,
  type FieldRefusal,
  type HouseholdDraft,
} from "@/ui/householdSteps/householdDraft";

/** One card for each step: a line for each person, and each refusal that blocks results. */
export function CheckStep({
  draft,
  refusals,
  onChangeStep,
}: {
  draft: HouseholdDraft;
  refusals: Map<string, FieldRefusal>;
  /** Goes back to the step at this index. */
  onChangeStep: (step: number) => void;
}) {
  return (
    <Stack spacing={2}>
      {entrySteps.map((entryStep, step) => {
        const refusalLines = fieldsOf(entryStep).flatMap(
          ({ path, partner }) => {
            const message = refusals.get(path)?.message;
            if (message === undefined) return [];
            return partner
              ? [`${personLabel(draft, partner)}: ${message}`]
              : [message];
          },
        );
        return (
          <Card key={entryStep.title}>
            <CardContent>
              <Stack
                direction="row"
                sx={{ justifyContent: "space-between", alignItems: "center" }}
              >
                <Typography variant="h6" component="h2">
                  {entryStep.title}
                </Typography>
                <Button
                  onClick={() => {
                    onChangeStep(step);
                  }}
                >
                  Change
                </Button>
              </Stack>
              {entryStep.summaryLines(draft).map((line) => (
                <Typography key={line}>{line}</Typography>
              ))}
              {refusalLines.map((line) => (
                <Typography key={line} color="error">
                  {line}
                </Typography>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </Stack>
  );
}

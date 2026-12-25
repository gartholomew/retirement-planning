import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  partners,
  type FieldPath,
  type HouseholdDraft,
  type YearMonth,
} from "@/engine";
import {
  personLabel,
  type FieldRefusal,
} from "@/ui/householdSteps/householdDraft";
import { fieldsOf, topics, type Topic } from "@/ui/householdSteps/topics";

/** One card for each topic: a line for each person, and each refusal that blocks results. */
export function ReviewStep({
  draft,
  balanceDate,
  refusals,
  onChangeStep,
}: {
  draft: HouseholdDraft;
  balanceDate: YearMonth;
  refusals: Map<FieldPath<HouseholdDraft>, FieldRefusal>;
  /** Goes back to the step at this index. */
  onChangeStep: (step: number) => void;
}) {
  return (
    <Stack spacing={2}>
      {topics.map((topic, step) => {
        const refusalLines = fieldsOf(topic).flatMap(({ path, partner }) => {
          const text = refusals.get(path)?.text;
          if (text === undefined) return [];
          return partner ? [`${personLabel(draft, partner)}: ${text}`] : [text];
        });
        return (
          <Card key={topic.title}>
            <CardContent>
              <Stack
                direction="row"
                sx={{ justifyContent: "space-between", alignItems: "center" }}
              >
                <Typography variant="h6" component="h2">
                  {topic.title}
                </Typography>
                <Button
                  onClick={() => {
                    onChangeStep(step);
                  }}
                >
                  Change
                </Button>
              </Stack>
              {summaryLines(topic, draft, balanceDate).map((line) => (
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

/** A topic's lines: one for each person it says something about, then the household's. */
const summaryLines = (
  { personFacts, householdFacts }: Topic,
  draft: HouseholdDraft,
  balanceDate: YearMonth,
) => [
  ...partners.flatMap((partner) => {
    const facts = personFacts(draft.people[partner], balanceDate);
    return facts.length > 0
      ? [`${personLabel(draft, partner)}: ${facts.join(", ")}`]
      : [];
  }),
  ...householdFacts(draft),
];

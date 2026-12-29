import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { partners, type HouseholdDraft, type YearMonth } from "@/engine";
import { personLabel } from "@/ui/householdSetup/householdDraft";
import type {
  FieldRefusal,
  HouseholdSetupTopic,
} from "@/ui/householdSetup/householdWizard";
import {
  topicContents,
  type TopicContent,
} from "@/ui/householdSetup/topicContents";

/** One card for each topic: a line for each person, and each refusal that blocks results. */
export function ReviewStep({
  topics,
  draft,
  balanceDate,
  refusalsIn,
  onChangeTopic,
}: {
  topics: readonly HouseholdSetupTopic[];
  draft: HouseholdDraft;
  balanceDate: YearMonth;
  refusalsIn: (topic: HouseholdSetupTopic) => FieldRefusal[];
  /** Goes back to this topic's step. */
  onChangeTopic: (topic: HouseholdSetupTopic) => void;
}) {
  return (
    <Stack spacing={2}>
      {topics.map((topic) => {
        const refusalLines = refusalsIn(topic).map(({ partner, text }) =>
          partner ? `${personLabel(draft, partner)}: ${text}` : text,
        );
        return (
          <Card key={topic}>
            <CardContent>
              <Stack
                direction="row"
                sx={{ justifyContent: "space-between", alignItems: "center" }}
              >
                <Typography variant="h6" component="h2">
                  {topic}
                </Typography>
                <Button
                  onClick={() => {
                    onChangeTopic(topic);
                  }}
                >
                  Change
                </Button>
              </Stack>
              {summaryLines(topicContents[topic], draft, balanceDate).map(
                (line) => (
                  <Typography key={line}>{line}</Typography>
                ),
              )}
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
  { personFacts, householdFacts }: TopicContent,
  draft: HouseholdDraft,
  balanceDate: YearMonth,
) => [
  ...partners.flatMap((partner) => {
    const facts = personFacts(draft.people[partner], balanceDate);
    return facts.length > 0
      ? [`${personLabel(draft, partner)}: ${facts.join(", ")}`]
      : [];
  }),
  ...householdFacts(draft, balanceDate),
];

import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { partnerKeys, type HouseholdDraft, type YearMonth } from "@/engine";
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
  onGoToTopic,
}: {
  topics: readonly HouseholdSetupTopic[];
  draft: HouseholdDraft;
  balanceDate: YearMonth;
  refusalsIn: (topic: HouseholdSetupTopic) => FieldRefusal[];
  /** Goes back to the step for the topic. */
  onGoToTopic: (topic: HouseholdSetupTopic) => void;
}) {
  return (
    <Stack spacing={2}>
      {topics.map((topic) => {
        const refusalLines = refusalsIn(topic).map(({ partnerKey, text }) =>
          partnerKey ? `${personLabel(draft, partnerKey)}: ${text}` : text,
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
                    onGoToTopic(topic);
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
  ...partnerKeys.flatMap((partnerKey) => {
    const facts = personFacts(draft.people[partnerKey], balanceDate);
    return facts.length > 0
      ? [`${personLabel(draft, partnerKey)}: ${facts.join(", ")}`]
      : [];
  }),
  ...householdFacts(draft, balanceDate),
];

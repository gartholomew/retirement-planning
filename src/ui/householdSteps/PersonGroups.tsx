import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ComponentType } from "react";
import {
  partners,
  type FieldPath,
  type Partner,
  type PersonDraft,
  type YearMonth,
} from "@/engine";
import { personLabel, personPath } from "@/ui/householdSteps/householdDraft";
import type { StepProps } from "@/ui/householdSteps/topicContents";

/** What one person's fields in a step get to show and change that person. */
export interface PersonFieldsProps {
  partner: Partner;
  person: PersonDraft;
  balanceDate: YearMonth;
  /** Replaces these facts about the person and keeps the rest. */
  onPersonChange: (facts: Partial<PersonDraft>) => void;
  /** The refusal's text to mark a field with, by its path in the person, or undefined to leave it unmarked. */
  refusalAt: (field: FieldPath<PersonDraft>) => string | undefined;
}

/** A step's fields for each person in a group headed by their name, side by side, or stacked on a phone. */
export function PersonGroups({
  draft,
  balanceDate,
  onDraftChange,
  refusalAt,
  Fields,
}: StepProps & { Fields: ComponentType<PersonFieldsProps> }) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
      {partners.map((partner) => {
        const person = draft.people[partner];
        const headingId = `${partner}-person`;
        return (
          <Paper
            key={partner}
            variant="outlined"
            role="group"
            aria-labelledby={headingId}
            sx={{ p: 2, flex: 1, minWidth: 0 }}
          >
            <Typography
              variant="h6"
              component="h2"
              id={headingId}
              sx={{ mb: 2 }}
            >
              {personLabel(draft, partner)}
            </Typography>
            <Stack spacing={2}>
              <Fields
                partner={partner}
                person={person}
                balanceDate={balanceDate}
                onPersonChange={(facts) => {
                  onDraftChange({
                    ...draft,
                    people: {
                      ...draft.people,
                      [partner]: { ...person, ...facts },
                    },
                  });
                }}
                refusalAt={(field) => refusalAt(personPath(partner, field))}
              />
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}

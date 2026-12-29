import Box from "@mui/material/Box";
import type { ComponentType } from "react";
import {
  partnerKeys,
  type FieldPath,
  type PartnerKey,
  type PersonDraft,
  type YearMonth,
} from "@/engine";
import { personLabel, personPath } from "@/ui/householdSetup/householdDraft";
import { OutlinedGroup } from "@/ui/householdSetup/OutlinedGroup";
import type { StepProps } from "@/ui/householdSetup/topicContents";

/** What one person's fields in a step get to show and change that person. */
export interface PersonFieldsProps {
  partnerKey: PartnerKey;
  person: PersonDraft;
  balanceDate: YearMonth;
  /** Replaces these facts about the person and keeps the rest. */
  onPersonChange: (facts: Partial<PersonDraft>) => void;
  /** The refusal's text to mark a field with, by its path in the person, or undefined to leave it unmarked. */
  refusalTextAt: (field: FieldPath<PersonDraft>) => string | undefined;
}

/**
 * A step's fields, in one group per person. Each group's heading is the person's name, or "First person" or "Second
 * person" until a name is entered. The groups are two columns, or one below MUI's md breakpoint, 900px.
 */
export function PersonGroups({
  draft,
  balanceDate,
  onDraftChange,
  refusalTextAt,
  Fields,
}: StepProps & { Fields: ComponentType<PersonFieldsProps> }) {
  return (
    <Box
      sx={{ display: "grid", gridTemplateColumns: { md: "1fr 1fr" }, gap: 3 }}
    >
      {partnerKeys.map((partnerKey) => {
        const person = draft.people[partnerKey];
        return (
          <OutlinedGroup
            key={partnerKey}
            name={personLabel(draft, partnerKey)}
            headingLevel="h2"
          >
            <Fields
              partnerKey={partnerKey}
              person={person}
              balanceDate={balanceDate}
              onPersonChange={(facts) => {
                onDraftChange({
                  ...draft,
                  people: {
                    ...draft.people,
                    [partnerKey]: { ...person, ...facts },
                  },
                });
              }}
              refusalTextAt={(field) =>
                refusalTextAt(personPath(partnerKey, field))
              }
            />
          </OutlinedGroup>
        );
      })}
    </Box>
  );
}

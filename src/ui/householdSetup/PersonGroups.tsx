import Stack from "@mui/material/Stack";
import type { ComponentType } from "react";
import {
  partners,
  type FieldPath,
  type Partner,
  type PersonDraft,
  type YearMonth,
} from "@/engine";
import { personLabel, personPath } from "@/ui/householdSetup/householdDraft";
import { OutlinedGroup } from "@/ui/householdSetup/OutlinedGroup";
import type { StepProps } from "@/ui/householdSetup/topicContents";
import type { WorkItOutProps } from "@/ui/householdSetup/workItOutAmounts";

/** What one person's fields in a step get to show and change that person. */
export interface PersonFieldsProps extends WorkItOutProps<
  FieldPath<PersonDraft>
> {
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
  workItOutAmountsAt,
  onWorkItOutAmountsChange,
  Fields,
}: StepProps & { Fields: ComponentType<PersonFieldsProps> }) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={3}
      sx={{ "& > *": { flex: 1, minWidth: 0 } }}
    >
      {partners.map((partner) => {
        const person = draft.people[partner];
        return (
          <OutlinedGroup
            key={partner}
            name={personLabel(draft, partner)}
            headingLevel="h2"
          >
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
              workItOutAmountsAt={(field) =>
                workItOutAmountsAt(personPath(partner, field))
              }
              onWorkItOutAmountsChange={(field, amounts) => {
                onWorkItOutAmountsChange(personPath(partner, field), amounts);
              }}
            />
          </OutlinedGroup>
        );
      })}
    </Stack>
  );
}

import type { ReactNode } from "react";
import {
  partners,
  type FieldPath,
  type HouseholdDraft,
  type Partner,
  type PersonDraft,
} from "@/engine";
import { dollars } from "@/ui/dollarFormat";
import { AgesAndPayStep } from "@/ui/householdSteps/AgesAndPayStep";
import { personLabel, personPath } from "@/ui/householdSteps/householdDraft";
import { SpendingStep } from "@/ui/householdSteps/SpendingStep";

/** What a step's form gets to show and change the draft. */
export interface StepProps {
  draft: HouseholdDraft;
  onDraftChange: (draft: HouseholdDraft) => void;
  /** The refusal's text to mark a field with, by its path in the household draft, or undefined to leave it unmarked. */
  refusalAt: (path: FieldPath<HouseholdDraft>) => string | undefined;
}

/** A step's subject: the household profile's fields it asks for, its form, and its lines on "Review". */
export interface Topic {
  title: string;
  /** Asked once for each person, such as `born`. */
  personFields: FieldPath<PersonDraft>[];
  /** Asked once for the household, such as `spendingWhileWorking`. */
  householdFields: FieldPath<Omit<HouseholdDraft, "people">>[];
  Form: (props: StepProps) => ReactNode;
  summaryLines: (draft: HouseholdDraft) => string[];
}

/** Each field a topic asks for: its path in the household draft, and whose it is, or null for the household's. */
export const fieldsOf = ({
  personFields,
  householdFields,
}: Topic): { path: FieldPath<HouseholdDraft>; partner: Partner | null }[] => [
  ...partners.flatMap((partner) =>
    personFields.map((field) => ({
      path: personPath(partner, field),
      partner,
    })),
  ),
  ...householdFields.map((path) => ({ path, partner: null })),
];

/** The topics setup asks about, in order. "Review" follows them. */
export const topics: Topic[] = [
  {
    title: "Ages and pay",
    personFields: ["name", "born", "retired", "pay"],
    householdFields: [],
    Form: AgesAndPayStep,
    summaryLines: (draft) =>
      partners.map((partner) => {
        const { born, retired, pay } = draft.people[partner];
        const facts = [
          ...(born
            ? [`born ${monthYear.format(new Date(born.year, born.month - 1))}`]
            : []),
          retired ? "retired" : "working",
          ...(pay === null
            ? []
            : [`${dollars.format(pay)} a year${retired ? " part-time" : ""}`]),
        ];
        return `${personLabel(draft, partner)}: ${facts.join(", ")}`;
      }),
  },
  {
    title: "Spending",
    personFields: [],
    householdFields: ["spendingWhileWorking"],
    Form: SpendingStep,
    summaryLines: ({ spendingWhileWorking }) =>
      spendingWhileWorking === null
        ? []
        : [
            `Spending while working: ${dollars.format(spendingWhileWorking)} a year`,
          ],
  },
];

const monthYear = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  year: "numeric",
});

import type { ReactNode } from "react";
import {
  partners,
  readEarningsTable,
  type FieldPath,
  type HouseholdDraft,
  type Partner,
  type PersonDraft,
  type YearMonth,
} from "@/engine";
import { dollars } from "@/ui/dollarFormat";
import { AgesAndPayStep } from "@/ui/householdSteps/AgesAndPayStep";
import { CppAndOasStep } from "@/ui/householdSteps/CppAndOasStep";
import { personPath } from "@/ui/householdSteps/householdDraft";
import { SpendingStep } from "@/ui/householdSteps/SpendingStep";

/** What a step's form gets to show and change the draft. */
export interface StepProps {
  draft: HouseholdDraft;
  balanceDate: YearMonth;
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
  /** What "Review" says about a person, in one line after their name. */
  personFacts: (person: PersonDraft, balanceDate: YearMonth) => string[];
  /** What "Review" says about the household, a line each. */
  householdFacts: (draft: HouseholdDraft) => string[];
  /** Whether the step offers "Skip for now", which does what "Next" does. */
  isSkippable?: (draft: HouseholdDraft) => boolean;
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
    personFacts: ({ born, retired, pay }) => [
      ...(born
        ? [`born ${monthYear.format(new Date(born.year, born.month - 1))}`]
        : []),
      retired ? "retired" : "working",
      ...(pay === null
        ? []
        : [`${dollars.format(pay)} a year${retired ? " part-time" : ""}`]),
    ],
    householdFacts: () => [],
  },
  {
    title: "CPP and OAS",
    personFields: ["cppEarningsTable", "yearsAbroad"],
    householdFields: [],
    Form: CppAndOasStep,
    personFacts: ({ cppEarningsTable, yearsAbroad }, balanceDate) => {
      const yearsRead = readEarningsTable(cppEarningsTable, balanceDate)
        .earningsRecord.size;
      return [
        yearsRead === 0
          ? "no earnings record"
          : `${years.format(yearsRead)} of earnings read`,
        ...(yearsAbroad === null
          ? []
          : [
              `${years.format(yearsAbroad)} lived outside Canada since turning 18`,
            ]),
      ];
    },
    householdFacts: () => [],
    isSkippable: ({ people }) =>
      partners.every((partner) => !people[partner].cppEarningsTable.trim()),
  },
  {
    title: "Spending",
    personFields: [],
    householdFields: ["spendingWhileWorking"],
    Form: SpendingStep,
    personFacts: () => [],
    householdFacts: ({ spendingWhileWorking }) =>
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

const years = new Intl.NumberFormat("en-CA", {
  style: "unit",
  unit: "year",
  unitDisplay: "long",
});

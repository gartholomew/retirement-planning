import type { ReactNode } from "react";
import {
  partners,
  readEarningsTable,
  type FieldPath,
  type HouseholdDraft,
  type PersonDraft,
  type YearMonth,
} from "@/engine";
import { dollars } from "@/ui/dollarFormat";
import { AgesAndPayStep } from "@/ui/householdSetup/AgesAndPayStep";
import { CppAndOasStep } from "@/ui/householdSetup/CppAndOasStep";
import { SavingsStep } from "@/ui/householdSetup/SavingsStep";
import { SpendingStep } from "@/ui/householdSetup/SpendingStep";
import type { HouseholdSetupTopic } from "@/ui/householdSetup/householdWizard";
import type { WorkItOutProps } from "@/ui/householdSetup/workItOutAmounts";

/** What a step's form gets to show and change the draft. */
export interface StepProps extends WorkItOutProps<FieldPath<HouseholdDraft>> {
  draft: HouseholdDraft;
  balanceDate: YearMonth;
  onDraftChange: (draft: HouseholdDraft) => void;
  /** The refusal's text to mark a field with, by its path in the household draft, or undefined to leave it unmarked. */
  refusalAt: (path: FieldPath<HouseholdDraft>) => string | undefined;
}

/** What a topic's step shows: its form, and its lines on "Review". */
export interface TopicContent {
  Form: (props: StepProps) => ReactNode;
  /** What "Review" says about a person, in one line after their name. */
  personFacts: (person: PersonDraft, balanceDate: YearMonth) => string[];
  /** What "Review" says about the household, a line each. */
  householdFacts: (draft: HouseholdDraft, balanceDate: YearMonth) => string[];
  /** Whether the step offers "Skip for now", which does what "Next" does. */
  isSkippable?: (draft: HouseholdDraft) => boolean;
}

export const topicContents: Record<HouseholdSetupTopic, TopicContent> = {
  "Ages and pay": {
    Form: AgesAndPayStep,
    personFacts: ({ born, retired, pay }) => [
      ...(born ? [`born ${monthInWords(born)}`] : []),
      retired ? "retired" : "working",
      ...(pay === null
        ? []
        : [`${dollars.format(pay)} a year${retired ? " part-time" : ""}`]),
    ],
    householdFacts: () => [],
  },
  "CPP and OAS": {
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
  Savings: {
    Form: SavingsStep,
    personFacts: ({ rrsp, tfsa, nonRegistered, employerShares }) => [
      `RRSP or RRIF ${dollarsOrZero(rrsp.balance)} with ${dollarsOrZero(rrsp.contributionRoomLeft)} of contribution room left`,
      `TFSA ${dollarsOrZero(tfsa.balance)} with ${dollarsOrZero(tfsa.contributionRoomLeft)} of contribution room left`,
      `non-registered ${dollarsOrZero(nonRegistered.balance)} with a book value of ${dollarsOrZero(nonRegistered.bookValue)}`,
      ...(employerShares && employerShares.purchaseYear !== null
        ? [
            `employer shares last bought in ${String(employerShares.purchaseYear)}`,
          ]
        : []),
    ],
    householdFacts: (_draft, balanceDate) => [
      `Balances updated: ${monthInWords(balanceDate)}`,
    ],
  },
  Spending: {
    Form: SpendingStep,
    personFacts: () => [],
    householdFacts: ({ spendingWhileWorking }) =>
      spendingWhileWorking === null
        ? []
        : [
            `Spending while working: ${dollars.format(spendingWhileWorking)} a year`,
          ],
  },
};

/** A blank amount counts as $0, so "Review" lists it as $0. */
const dollarsOrZero = (amount: number | null) => dollars.format(amount ?? 0);

const monthInWords = ({ year, month }: YearMonth) =>
  monthYear.format(new Date(year, month - 1));

const monthYear = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  year: "numeric",
});

const years = new Intl.NumberFormat("en-CA", {
  style: "unit",
  unit: "year",
  unitDisplay: "long",
});

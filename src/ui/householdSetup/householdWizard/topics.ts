import {
  partnerKeys,
  type FieldPath,
  type HouseholdDraft,
  type PersonDraft,
} from "@/engine";
import { personPath } from "@/ui/householdSetup/householdDraft";

/** The topics setup asks about, a step each, in order. "Review" follows them. */
export const householdSetupTopics = [
  "Ages and pay",
  "CPP and OAS",
  "Savings",
  "Spending",
] as const;

/** A step's subject, which is also its title. */
export type HouseholdSetupTopic = (typeof householdSetupTopics)[number];

/** The step that asks for each field about a person. */
const topicOfPersonField: Record<
  FieldPath<PersonDraft>,
  HouseholdSetupTopic
> = {
  name: "Ages and pay",
  born: "Ages and pay",
  // eslint-disable-next-line unicorn/consistent-boolean-name -- The value is the field's topic, not a boolean.
  isRetired: "Ages and pay",
  pay: "Ages and pay",
  cppEarningsTable: "CPP and OAS",
  yearsAbroad: "CPP and OAS",
  "rrsp.balance": "Savings",
  "rrsp.statedContributionRoom": "Savings",
  "rrsp.uncountedContributions": "Savings",
  "tfsa.balance": "Savings",
  "tfsa.statedContributionRoom": "Savings",
  "tfsa.uncountedContributions": "Savings",
  "nonRegistered.balance": "Savings",
  "nonRegistered.bookValue": "Savings",
  "employerShares.purchaseYear": "Savings",
};

/** The step that asks for each field about the household, or null while none does. */
const topicOfHouseholdField: Record<
  FieldPath<Omit<HouseholdDraft, "people">>,
  HouseholdSetupTopic | null
> = {
  spendingWhileWorking: "Spending",
  // TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: no step asks for these fields, so a refusal of one shows nowhere; name the Mortgage step.
  "mortgage.balance": null,
  "mortgage.rate": null,
  "mortgage.regularPayment": null,
  "mortgage.paymentsPerYear": null,
  "mortgage.termEnd": null,
  "mortgage.amountFirstBorrowed": null,
};

/** Each field in a table of topics, with its topic. */
const entriesOf = <Field extends string>(
  topicOfField: Record<Field, HouseholdSetupTopic | null>,
) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- Object.entries types every key as a string, but each table above is written out with exactly its fields.
  Object.entries(topicOfField) as [Field, HouseholdSetupTopic | null][];

/**
 * Every field of the household draft: its path, whose it is, or null for the household's, and its topic. Partner A's come
 * first, then partner B's, then the household's.
 */
export const householdDraftFields = [
  ...partnerKeys.flatMap((partnerKey) =>
    entriesOf(topicOfPersonField).map(([field, topic]) => ({
      path: personPath(partnerKey, field),
      partnerKey,
      topic,
    })),
  ),
  ...entriesOf(topicOfHouseholdField).map(([path, topic]) => ({
    path,
    partnerKey: null,
    topic,
  })),
];

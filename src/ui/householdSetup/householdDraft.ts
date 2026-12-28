import {
  eachPartner,
  type FieldPath,
  type HouseholdDraft,
  type Partner,
  type PersonDraft,
} from "@/engine";

/**
 * The household draft before any step: every field blank, including those no step asks for yet. Only years abroad starts
 * filled in, at 0, since most people have none.
 */
export const blankDraft: HouseholdDraft = {
  people: eachPartner(() => ({
    name: "",
    born: null,
    retired: false,
    pay: null,
    cppEarningsTable: "",
    yearsAbroad: 0,
    rrsp: {
      balance: null,
      statedContributionRoom: null,
      uncountedContributions: null,
    },
    tfsa: {
      balance: null,
      statedContributionRoom: null,
      uncountedContributions: null,
    },
    nonRegistered: { balance: null, bookValue: null },
    employerShares: null,
  })),
  spendingWhileWorking: null,
  mortgage: null,
};

/** A person's field's path in the household draft, such as `people.first.born`. */
export const personPath = (
  partner: Partner,
  field: FieldPath<PersonDraft>,
): FieldPath<HouseholdDraft> => `people.${partner}.${field}`;

/** A person's first name or nickname, or which person they are until it's entered. */
export const personLabel = ({ people }: HouseholdDraft, partner: Partner) =>
  people[partner].name.trim() ||
  (partner === "first" ? "First person" : "Second person");

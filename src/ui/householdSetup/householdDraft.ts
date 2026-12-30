import {
  eachPartner,
  type FieldPath,
  type HouseholdDraft,
  type PartnerKey,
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
    isRetired: false,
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

/** A person's field's path in the household draft, such as `people.partnerA.born`. */
export const personPath = (
  partnerKey: PartnerKey,
  field: FieldPath<PersonDraft>,
): FieldPath<HouseholdDraft> => `people.${partnerKey}.${field}`;

/** A person's first name or nickname, or which person they are until it's entered. */
export const personLabel = (
  { people }: HouseholdDraft,
  partnerKey: PartnerKey,
) =>
  people[partnerKey].name.trim() ||
  (partnerKey === "partnerA" ? "First person" : "Second person");

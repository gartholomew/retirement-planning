import {
  eachPartner,
  householdDraftCheck,
  type FieldPath,
  type HouseholdDraft,
  type HouseholdDraftRefusalReason,
  type Partner,
  type PersonDraft,
  type RequiredField,
  type YearMonth,
} from "@/engine";

/** A value the household profile can't take yet. */
export interface FieldRefusal {
  text: string;
  /** A missing field is marked only once "Next" is pressed. Any other refusal is marked as it's typed. */
  isMissing: boolean;
}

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
    rrsp: { balance: null, roomLeft: null },
    tfsa: { balance: null, roomLeft: null },
    nonRegistered: { balance: null, bookValue: null },
    employerShares: null,
  })),
  spendingWhileWorking: null,
  mortgage: null,
};

/** Each field refused, keyed by its path in the household draft, such as `people.first.born`. */
export const refusalsOf = (
  draft: HouseholdDraft,
  balanceDate: YearMonth,
): Map<FieldPath<HouseholdDraft>, FieldRefusal> =>
  new Map(
    householdDraftCheck(draft, balanceDate).refusals.map(({ path, reason }) => [
      path,
      { text: refusalText(reason), isMissing: reason.kind === "missing" },
    ]),
  );

/** A person's field's path in the household draft, such as `people.first.born`. */
export const personPath = (
  partner: Partner,
  field: FieldPath<PersonDraft>,
): FieldPath<HouseholdDraft> => `people.${partner}.${field}`;

/** A person's first name or nickname, or which person they are until it's entered. */
export const personLabel = ({ people }: HouseholdDraft, partner: Partner) =>
  people[partner].name.trim() ||
  (partner === "first" ? "First person" : "Second person");

/** The planner's words for why it refuses a value in the household profile. */
function refusalText(reason: HouseholdDraftRefusalReason): string {
  switch (reason.kind) {
    case "notANumber":
      return "Enter a number";
    case "notWhole":
      return "Enter a whole number";
    case "notAboveZero":
      return "Must be more than 0";
    case "belowMinimum":
      return `At least ${String(reason.minimum)}`;
    case "malformed":
      return "Check this value";
    case "under18":
      return "Must be 18 or older";
    case "noDeathAgeLeft":
      return "Check the year";
    case "tooManyYearsAbroad":
      return `At most ${String(reason.yearsSince18)}`;
    case "flaggedEarningsTableRows":
      return "Some lines of the earnings record can't be read. Fix them or clear the box.";
    case "noRetirementDateLeft":
      return "Must be retired by the year they turn 70";
    case "purchasedAfterBalanceDate":
      return "Can't be in the future";
    case "interestNotCovered":
      return "Doesn't cover a payment's interest";
    case "termEnded":
      return "This term has ended";
    case "termOver10Years":
      return "A term is at most 10 years";
    case "firstBorrowedBelowBalance":
      return "Can't be less than the balance owed";
    case "missing":
      return missingFieldText(reason.field);
  }
}

/** The planner's words for a field it needs that's still blank. */
function missingFieldText(field: RequiredField): string {
  switch (field) {
    case "name":
      return "Enter a first name or nickname";
    case "born":
      return "Enter the month and year of birth";
    case "pay":
      return "Enter pay, or mark them as retired";
    // TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: words the missing purchase year with drafted text no step shows; the employer shares step's text.
    case "employerShares.purchaseYear":
      return "Enter the year of the most recent purchase";
    case "spendingWhileWorking":
      return "Enter spending per year";
    // TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: words each missing mortgage field with drafted text no step shows; the Mortgage step's text.
    case "mortgage.balance":
      return "Enter the balance owed";
    case "mortgage.rate":
      return "Enter the interest rate";
    case "mortgage.regularPayment":
      return "Enter the regular payment";
    case "mortgage.paymentsPerYear":
      return "Choose how often it's paid";
    case "mortgage.termEnd":
      return "Enter the month the current term ends";
    case "mortgage.amountFirstBorrowed":
      return "Enter the amount first borrowed";
  }
}

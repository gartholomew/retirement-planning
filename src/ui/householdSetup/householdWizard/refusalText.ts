import type { HouseholdDraftRefusalReason, RequiredField } from "@/engine";
import { dollars } from "@/ui/dollarFormat";

/** Why "Next" won't leave a field's step. */
export type HouseholdSetupRefusalReason =
  | HouseholdDraftRefusalReason
  /** The field's "Work it out" has amounts typed that "Use" hasn't put in the field. */
  | { kind: "amountsNotUsed" };

/** The planner's words for why it refuses a field in setup. */
export function refusalText(reason: HouseholdSetupRefusalReason): string {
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
    case "aboveTotalTfsaDollarLimit":
      return `At most ${dollars.format(reason.totalTfsaDollarLimit)}`;
    case "noRetirementDateLeft":
      return "Must be retired by the year they turn 70";
    case "purchasedBeforeBirth":
      return "Can't be before the year of birth";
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
    case "amountsNotUsed":
      return 'Finish or close "Work it out"';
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

import {
  eachPartner,
  householdProfileRefusals,
  partners,
  type HouseholdProfile,
  type HouseholdProfileRefusalReason,
  type Partner,
  type PerPartner,
  type YearMonth,
} from "@/engine";

/** The household profile as the steps hold it while it's entered, each field blank until it is. */
export interface HouseholdDraft {
  people: PerPartner<PersonDraft>;
  spendingWhileWorking: number | null;
}

export interface PersonDraft {
  name: string;
  born: YearMonth | null;
  retired: boolean;
  /** For someone retired, blank means no part-time pay. */
  pay: number | null;
}

/** A value the household profile can't take yet. */
export interface FieldRefusal {
  text: string;
  /** A missing field is marked only once "Next" is pressed. Any other refusal is marked as it's typed. */
  isMissing: boolean;
}

export const blankDraft: HouseholdDraft = {
  people: eachPartner(() => ({
    name: "",
    born: null,
    retired: false,
    pay: null,
  })),
  spendingWhileWorking: null,
};

/**
 * The household profile the draft describes, with every balance and all room at $0. The steps finish only once
 * nothing is refused, so the stand-ins for a missing birth month and spending are never saved.
 */
export function householdProfileOf(
  { people, spendingWhileWorking }: HouseholdDraft,
  balanceDate: YearMonth,
): HouseholdProfile {
  return {
    people: eachPartner((partner) => {
      const { name, born, retired, pay } = people[partner];
      return {
        name,
        // A blank birth month stands in as an age every rule accepts, so it's refused only as missing.
        born: born ?? { year: balanceDate.year - 40, month: 1 },
        retired,
        pay: pay ?? 0,
        cppEarningsTable: "",
        yearsAbroad: 0,
        rrsp: { balance: 0, roomLeft: 0 },
        tfsa: { balance: 0, roomLeft: 0 },
        nonRegistered: { balance: 0, bookValue: 0 },
        employerShares: null,
      };
    }),
    spendingWhileWorking: spendingWhileWorking ?? 0,
    mortgage: null,
    balanceDate,
  };
}

/** Each field refused, keyed by its path in the household profile, such as `people.first.born`. */
export function refusalsOf(
  draft: HouseholdDraft,
  balanceDate: YearMonth,
): Map<string, FieldRefusal> {
  const refusals = new Map(
    householdProfileRefusals(householdProfileOf(draft, balanceDate)).map(
      ({ path, reason }) => [
        path.join("."),
        { text: refusalText(reason), isMissing: false },
      ],
    ),
  );
  // A blank name is refused as malformed too, but it's missing, so it gets the missing field's text.
  for (const [path, text] of missingFields(draft))
    refusals.set(path, { text, isMissing: true });
  return refusals;
}

/** A person's field's path in the household profile, such as `people.first.born`. */
export const personPath = (partner: Partner, field: keyof PersonDraft) =>
  `people.${partner}.${field}`;

/** A person's first name or nickname, or which person they are until it's entered. */
export const personLabel = ({ people }: HouseholdDraft, partner: Partner) =>
  people[partner].name.trim() ||
  (partner === "first" ? "First person" : "Second person");

/** The planner's words for why it refuses a value in the household profile. */
function refusalText(reason: HouseholdProfileRefusalReason): string {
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
  }
}

/** Each field the planner needs that's still blank, by its path, with its refusal's text. */
function missingFields({
  people,
  spendingWhileWorking,
}: HouseholdDraft): [string, string][] {
  const missing: [string, string][] = [];
  for (const partner of partners) {
    const { name, born, retired, pay } = people[partner];
    if (!name.trim())
      missing.push([
        personPath(partner, "name"),
        "Enter a first name or nickname",
      ]);
    if (!born)
      missing.push([
        personPath(partner, "born"),
        "Enter the month and year of birth",
      ]);
    if (!retired && pay === null)
      missing.push([
        personPath(partner, "pay"),
        "Enter pay, or mark them as retired",
      ]);
  }
  if (spendingWhileWorking === null)
    missing.push(["spendingWhileWorking", "Enter spending per year"]);
  return missing;
}

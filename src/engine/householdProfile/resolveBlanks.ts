import type { YearMonth } from "@/engine/dates";
import {
  joinFieldPath,
  type HouseholdDraftRefusal,
} from "@/engine/householdProfile/householdDraftRefusal";
import type {
  FieldPath,
  HouseholdDraft,
  HouseholdProfile,
  Mortgage,
  MortgageDraft,
  Person,
  PersonDraft,
  RegisteredAccount,
  RegisteredAccountDraft,
} from "@/engine/householdProfile/householdProfile";
import { eachPartner } from "@/engine/householdProfile/partners";
import type { Refusal } from "@/engine/refusal";

/** Why the planner refuses a blank in a household draft: it needs the field before results. */
export interface MissingFieldRefusalReason {
  kind: "missing";
  field: RequiredField;
}

/**
 * A field the planner needs before results. A person's fields leave out which person, such as `born`, since both
 * people need the same ones.
 */
export type RequiredField = Extract<
  FieldPath<PersonDraft> | FieldPath<Omit<HouseholdDraft, "people">>,
  | "name"
  | "born"
  | "pay"
  | "employerShares.purchaseYear"
  | "spendingWhileWorking"
  | "mortgage.balance"
  | "mortgage.rate"
  | "mortgage.regularPayment"
  | "mortgage.paymentsPerYear"
  | "mortgage.termEnd"
  | "mortgage.amountFirstBorrowed"
>;

/**
 * Resolve each blank in the draft: fill it with what it counts as, such as $0, or mark it missing if the planner needs
 * it. The mark is an object keyed by a symbol, which no value in a draft can be. The mark sits where the field's value
 * would go, so the walk that turns each mark into a refusal also has the refusal's path. The result has a household
 * profile only when the walk finds no marks.
 */
export function resolveBlanks(draft: HouseholdDraft): ResolveBlanksResult {
  const resolved = resolveHouseholdBlanks(draft);
  const missingFieldRefusals = missingFieldRefusalsIn(resolved, []).map(
    joinFieldPath,
  );
  return {
    missingFieldRefusals,
    householdProfile:
      missingFieldRefusals.length === 0
        ? // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- The walk reads its value as unknown, so finding no field marked missing can't narrow the type, though it makes the household profile whole.
          (resolved as UndatedHouseholdProfile)
        : null,
  };
}

/** A household draft's blanks, resolved. */
interface ResolveBlanksResult {
  /** A refusal for each blank field the planner needs. */
  missingFieldRefusals: HouseholdDraftRefusal<MissingFieldRefusalReason>[];
  /** The household profile the draft describes. null while a field it needs is blank. */
  householdProfile: UndatedHouseholdProfile | null;
}

/** A household profile without its balance date, which a draft doesn't have. */
type UndatedHouseholdProfile = Omit<HouseholdProfile, "balanceDate">;

function resolveHouseholdBlanks({
  people,
  spendingWhileWorking,
  mortgage,
}: HouseholdDraft): WithMissing<UndatedHouseholdProfile> {
  return {
    people: eachPartner((partnerKey) =>
      resolvePersonBlanks(people[partnerKey]),
    ),
    spendingWhileWorking:
      spendingWhileWorking ?? missingField("spendingWhileWorking"),
    mortgage: mortgage && resolveMortgageBlanks(mortgage),
  };
}

function resolvePersonBlanks({
  name,
  born,
  isRetired,
  pay,
  cppEarningsTable,
  yearsAbroad,
  rrsp,
  tfsa,
  nonRegistered,
  employerShares,
}: PersonDraft): WithMissing<Person> {
  return {
    name: name.trim() ? name : missingField("name"),
    born: born ?? missingField("born"),
    isRetired,
    // For someone retired, blank means no part-time pay.
    pay: pay ?? (isRetired ? 0 : missingField("pay")),
    cppEarningsTable,
    yearsAbroad: yearsAbroad ?? 0,
    rrsp: resolveRegisteredAccountBlanks(rrsp),
    tfsa: resolveRegisteredAccountBlanks(tfsa),
    // A blank book value counts the whole value as gain.
    nonRegistered: {
      balance: nonRegistered.balance ?? 0,
      bookValue: nonRegistered.bookValue ?? 0,
    },
    employerShares: employerShares && {
      purchaseYear:
        employerShares.purchaseYear ??
        missingField("employerShares.purchaseYear"),
    },
  };
}

const resolveRegisteredAccountBlanks = ({
  balance,
  statedContributionRoom,
  uncountedContributions,
}: RegisteredAccountDraft): RegisteredAccount => ({
  balance: balance ?? 0,
  statedContributionRoom: statedContributionRoom ?? 0,
  uncountedContributions: uncountedContributions ?? 0,
});

function resolveMortgageBlanks({
  balance,
  rate,
  regularPayment,
  paymentsPerYear,
  termEnd,
  amountFirstBorrowed,
}: MortgageDraft): WithMissing<Mortgage> {
  return {
    balance: balance ?? missingField("mortgage.balance"),
    rate: rate ?? missingField("mortgage.rate"),
    regularPayment: regularPayment ?? missingField("mortgage.regularPayment"),
    paymentsPerYear:
      paymentsPerYear ?? missingField("mortgage.paymentsPerYear"),
    termEnd: termEnd ?? missingField("mortgage.termEnd"),
    amountFirstBorrowed:
      amountFirstBorrowed ?? missingField("mortgage.amountFirstBorrowed"),
  };
}

/** A refusal for each field marked missing in `value`, whose own path is `pathAbove`. */
function missingFieldRefusalsIn(
  value: unknown,
  pathAbove: PropertyKey[],
): Refusal<MissingFieldRefusalReason>[] {
  if (isMissingField(value))
    return [
      {
        path: pathAbove,
        reason: { kind: "missing", field: value[missingFieldKey] },
      },
    ];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) =>
    missingFieldRefusalsIn(inner, [...pathAbove, key]),
  );
}

const missingFieldKey = Symbol("missing field");

/** A field the planner needs that's still blank. */
interface MissingField {
  [missingFieldKey]: RequiredField;
}

const missingField = (field: RequiredField): MissingField => ({
  [missingFieldKey]: field,
});

const isMissingField = (value: unknown): value is MissingField =>
  typeof value === "object" && value !== null && missingFieldKey in value;

/**
 * `T` with each field the planner needs marked missing while it's blank. A draft's null has no place in it, so each
 * field that may be blank must say what its blank counts as.
 */
type WithMissing<T> = null extends T
  ? WithMissing<NonNullable<T>> | null
  : [T] extends [string | number | boolean | YearMonth]
    ? T | MissingField
    : { [K in keyof T]: WithMissing<T[K]> };

import {
  householdProfileSchema,
  monthsSinceYearZero,
  perPartner,
  scenarioRefusals,
  scenarioSchema,
  yearMonthSchema,
  z,
  type HouseholdProfile,
  type PerPartner,
  type Scenario,
  type YearMonth,
} from "@/engine";
import { SCHEMA_VERSION } from "@/plan/migrations";

/** Everything this browser keeps for the household, as it's stored. */
export interface StoredPlan {
  schemaVersion: typeof SCHEMA_VERSION;
  plan: Plan;
  updateMonths: UpdateMonths;
  /** null until the plan is first shared. */
  lastShare: LastShare | null;
  /** null until the plan passphrase is set. */
  passphraseKey: PassphraseKey | null;
}

/** A household profile and its saved scenarios, in tab order. */
export interface Plan {
  householdProfile: HouseholdProfile;
  scenarios: SavedScenario[];
}

export interface SavedScenario extends Scenario {
  /** Kept through renames, so changes can be counted against the plan as last shared. */
  id: string;
  name: string;
}

/** Each person's update month and the mortgage balance's. The latest of them is the balance date. */
export interface UpdateMonths {
  people: PerPartner<YearMonth>;
  /** null when there's no mortgage. */
  mortgageBalance: YearMonth | null;
}

export interface LastShare {
  /** Milliseconds since 1970. */
  at: number;
  /** The plan as it was shared, which changes since are counted against. */
  plan: Plan;
}

/** The key derived from the plan passphrase, never the passphrase, both in base64url. */
export interface PassphraseKey {
  key: string;
  salt: string;
}

const savedScenarioSchema = scenarioSchema.extend({
  id: z.string().min(1),
  name: z.string().regex(/\S/),
});

const planSchema = z
  .strictObject({
    householdProfile: householdProfileSchema,
    scenarios: z.array(savedScenarioSchema).min(1),
  })
  .superRefine(({ householdProfile, scenarios }, ctx) => {
    scenarios.forEach((scenario, i) => {
      if (scenarios.findIndex(({ id }) => id === scenario.id) !== i)
        ctx.addIssue({
          code: "custom",
          path: ["scenarios", i, "id"],
          message: "Already used",
        });
      for (const { path, message } of scenarioRefusals(
        householdProfile,
        scenario,
      ))
        ctx.addIssue({
          code: "custom",
          path: ["scenarios", i, ...path],
          message,
        });
    });
  });

export const storedPlanSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    plan: planSchema,
    updateMonths: z.strictObject({
      people: perPartner(yearMonthSchema),
      mortgageBalance: yearMonthSchema.nullable(),
    }),
    lastShare: z
      .strictObject({ at: z.int().nonnegative(), plan: planSchema })
      .nullable(),
    passphraseKey: z
      .strictObject({ key: z.base64url(), salt: z.base64url() })
      .nullable(),
  })
  .refine(
    ({ plan, updateMonths }) =>
      (plan.householdProfile.mortgage === null) ===
      (updateMonths.mortgageBalance === null),
    {
      path: ["updateMonths", "mortgageBalance"],
      message: "Only with a mortgage",
    },
  )
  .refine(
    ({ plan, updateMonths }) =>
      monthsSinceYearZero(plan.householdProfile.balanceDate) ===
      monthsSinceYearZero(latestUpdateMonth(updateMonths)),
    {
      path: ["plan", "householdProfile", "balanceDate"],
      message: "Must be the latest update month",
    },
  );

function latestUpdateMonth({ people, mortgageBalance }: UpdateMonths) {
  return [people.first, people.second, mortgageBalance]
    .filter((month) => month !== null)
    .reduce((latest, month) =>
      monthsSinceYearZero(month) > monthsSinceYearZero(latest) ? month : latest,
    );
}

import { z } from "zod";
import {
  householdProfileSchema,
  scenarioRefusals,
  scenarioSchema,
  yearMonthSchema,
} from "../engine/schema";

// migrations[n - 1] turns a stored plan at version n into version n + 1, so any older copy reaches this one.
const migrations: readonly ((storedPlan: unknown) => unknown)[] = [];
export const SCHEMA_VERSION = migrations.length + 1;

const savedScenarioSchema = scenarioSchema.extend({
  id: z.string().min(1),
  name: z.string().regex(/\S/),
});
export type SavedScenario = z.infer<typeof savedScenarioSchema>;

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
export type Plan = z.infer<typeof planSchema>;

const personUpdateMonthsSchema = z.strictObject({
  rrsp: z.strictObject({ balance: yearMonthSchema, roomLeft: yearMonthSchema }),
  tfsa: z.strictObject({ balance: yearMonthSchema, roomLeft: yearMonthSchema }),
  nonRegistered: z.strictObject({
    balance: yearMonthSchema,
    bookValue: yearMonthSchema,
  }),
});

export const storedPlanSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    plan: planSchema,
    // The month each position field was last saved. Saving one also sets the balance date to that month.
    positionUpdateMonths: z.strictObject({
      people: z.tuple([personUpdateMonthsSchema, personUpdateMonthsSchema]),
      mortgageBalance: yearMonthSchema.nullable(),
    }),
    // `at` is milliseconds since 1970. The plan as last shared is what changes are counted against.
    lastShare: z
      .strictObject({ at: z.int().nonnegative(), plan: planSchema })
      .nullable(),
    // The key derived from the plan passphrase, never the passphrase.
    passphraseKey: z
      .strictObject({ key: z.base64url(), salt: z.base64url() })
      .nullable(),
  })
  .refine(
    ({ plan, positionUpdateMonths }) =>
      (plan.householdProfile.mortgage === null) ===
      (positionUpdateMonths.mortgageBalance === null),
    {
      path: ["positionUpdateMonths", "mortgageBalance"],
      message: "Only with a mortgage",
    },
  );
export type StoredPlan = z.infer<typeof storedPlanSchema>;

export type OpenedPlan =
  | { kind: "opened"; storedPlan: StoredPlan }
  | { kind: "newer" }
  | { kind: "refused" };

/** The load boundary: the wrapper and version, then each migration in turn, then the current schema. */
export function openStoredPlan(data: unknown): OpenedPlan {
  const wrapper = z
    .looseObject({ schemaVersion: z.int().min(1) })
    .safeParse(data);
  if (!wrapper.success) return { kind: "refused" };
  if (wrapper.data.schemaVersion > SCHEMA_VERSION) return { kind: "newer" };
  const migrated = migrations
    .slice(wrapper.data.schemaVersion - 1)
    .reduce((older, migrate) => migrate(older), data);
  const result = storedPlanSchema.safeParse(migrated);
  return result.success
    ? { kind: "opened", storedPlan: result.data }
    : { kind: "refused" };
}

const STORAGE_KEY = "plan";

/** Opens the plan this browser keeps, or null when it keeps none. A refused copy is never written over here. */
export function loadPlan(storage: Pick<Storage, "getItem">): OpenedPlan | null {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { kind: "refused" };
  }
  return openStoredPlan(data);
}

/** Throws rather than write a plan the next load would refuse. */
export function savePlan(
  storage: Pick<Storage, "setItem">,
  storedPlan: StoredPlan,
) {
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify(storedPlanSchema.parse(storedPlan)),
  );
}

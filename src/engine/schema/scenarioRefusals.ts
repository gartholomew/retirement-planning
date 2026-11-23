import type { HouseholdProfile } from "@/engine/schema/householdProfile";
import { partners, type PerPartner } from "@/engine/schema/partners";
import { scenarioSchema, type Scenario } from "@/engine/schema/scenario";
import {
  validScenarioRanges,
  type Range,
  type ValidScenarioRanges,
} from "@/engine/schema/validScenarioRanges";
import { z } from "@/engine/zod";

/** What a scenario can't hold given its household profile. The engine never sees a scenario with any. */
export function scenarioRefusals(
  profile: HouseholdProfile,
  scenario: Scenario,
): z.core.$ZodIssue[] {
  const schema = scenarioSchemaFor(profile, scenario.assumptions.deathAges);
  return schema.safeParse(scenario).error?.issues ?? [];
}

/** The scenario schema, with each lever held to what this household and these death ages allow. */
function scenarioSchemaFor(
  profile: HouseholdProfile,
  deathAges: PerPartner<number>,
) {
  const validRanges = validScenarioRanges(profile, deathAges);
  const { plannedRetirementYear, deathAge } = validRanges;
  const { assumptions, oneTimeCosts } = scenarioSchema.shape;
  const nobodyWorking = partners.every(
    (partner) => !plannedRetirementYear[partner],
  );
  // Loose, since scenarioSchema has already refused unknown fields and a saved scenario adds its id and name.
  return scenarioSchema
    .extend({
      ...(nobodyWorking && { headline: headlineWithNobodyWorking }),
      people: z.strictObject({
        first: leversRetiringIn(plannedRetirementYear.first),
        second: leversRetiringIn(plannedRetirementYear.second),
      }),
      assumptions: assumptions.extend({
        deathAges: z.strictObject({
          first: intIn(deathAge.first),
          second: intIn(deathAge.second),
        }),
      }),
      equityPayout: equityPayoutFor(profile, validRanges),
      mortgagePrepayments: prepaymentsIn(validRanges.prepaymentYear),
      oneTimeCosts: z.array(
        oneTimeCosts.element.extend({
          year: intIn(validRanges.oneTimeCostYear),
        }),
      ),
    })
    .loose();
}

const fromTo = ({ min, max }: Range) => `From ${String(min)} to ${String(max)}`;

const intIn = (range: Range) =>
  z
    .int(fromTo(range))
    .min(range.min, fromTo(range))
    .max(range.max, fromTo(range));

const headlineWithNobodyWorking = z
  .literal("sustainableSpending", "No retirement date to solve for")
  .nullable();

/** One person's levers, for someone working, who retires in this range, or someone retired: null. */
const leversRetiringIn = (range: Range | null) =>
  scenarioSchema.shape.people.valueType.extend({
    plannedRetirementYear: range
      ? intIn(range)
      : z.null("None for someone already retired"),
  });

const equityPayoutFor = (
  { people }: HouseholdProfile,
  { equityPayoutYear }: ValidScenarioRanges,
) =>
  scenarioSchema.shape.equityPayout
    .unwrap()
    .extend({
      holder: z
        .enum(partners)
        .refine(
          (holder) => people[holder].employerShares !== null,
          "Holds no employer shares",
        ),
    })
    .superRefine(({ holder, year }, ctx) => {
      // The latest year depends on whose payout it is.
      const range = equityPayoutYear[holder];
      if (year < range.min || year > range.max)
        ctx.addIssue({
          code: "custom",
          path: ["year"],
          message: fromTo(range),
        });
    })
    .nullable();

/** Prepayments, one a year in this range, or none without a mortgage: null. */
const prepaymentsIn = (range: Range | null) => {
  const { mortgagePrepayments } = scenarioSchema.shape;
  if (!range) return mortgagePrepayments.max(0, "Needs a mortgage");
  return z
    .array(mortgagePrepayments.element.extend({ year: intIn(range) }))
    .superRefine((prepayments, ctx) => {
      prepayments.forEach(({ year }, i) => {
        if (prepayments.findIndex((other) => other.year === year) !== i)
          ctx.addIssue({
            code: "custom",
            path: [i, "year"],
            message: "One a year",
          });
      });
    });
};

import { describe, expect, test } from "vitest";
import {
  bothRetiringIn,
  bothWorking,
  exampleHouseholdProfileWith,
  newScenarioWith,
} from "@/engine/exampleHousehold.helpers.test";
import { runScenario } from "@/engine/projection/runScenario";

describe("a person's payroll deductions", () => {
  test("are the CPP contributions and EI premium on their own pay, at their own age, at the year's rates", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 12 },
      people: {
        partnerA: { born: { year: 1985, month: 3 }, pay: 100_000 },
        // Turned 70 in 2025, so they no longer contribute to CPP. Scenario limits don't allow career pay this late.
        partnerB: { born: { year: 1955, month: 6 }, pay: 50_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050), {
      assumptions: { wageGrowth: 0 },
    });
    const [y2027] = runScenario(householdProfile, scenario).years;
    // Partner A's pay is high enough to reach each of CRA's maximums for 2027: $4,209 of base and first additional CPP
    // contributions, $428 of second additional contributions and a $1,161.12 EI premium. Partner B pays only an EI
    // premium, 1.64% of $50,000.
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
    expect(y2027?.people.partnerA.payrollDeductions).toBeCloseTo(5_798.12);
    expect(y2027?.people.partnerB.payrollDeductions).toBeCloseTo(820);
  });

  test("in the opening year are its months' share of the payroll deductions on pay at its yearly rate", () => {
    const householdProfile = exampleHouseholdProfileWith(bothWorking, {
      balanceDate: { year: 2026, month: 9 },
      people: {
        partnerA: { born: { year: 1985, month: 3 }, pay: 64_000 },
      },
    });
    const scenario = newScenarioWith(householdProfile, bothRetiringIn(2050));
    const [y2026] = runScenario(householdProfile, scenario).years;
    // October to December: 3/12 of the $4,642.95 due on $64,000. That is 5.95% of the pay above the $3,500 basic
    // exemption, and an EI premium of 1.63% of all of it, from the CRA pages above.
    expect(y2026?.people.partnerA.payrollDeductions).toBeCloseTo(1_160.74);
  });
});

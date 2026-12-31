import type { Projection } from "@/engine";
import { IncomeWithdrawalsAndSpendingChart } from "@/ui/workspace/projectionCharts/IncomeWithdrawalsAndSpendingChart";
import { InvestmentsChart } from "@/ui/workspace/projectionCharts/InvestmentsChart";

/** A projection's charts: the household's investments, then its income and withdrawals against its spending, tax and payroll deductions. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/86): shortcut: always draws the scenario as it's set;
// draw it under the stress test that's switched on, and name the test.
export function ProjectionCharts({ years }: Pick<Projection, "years">) {
  // As when both people die in the balance date's year and it ends that December.
  if (years.length === 0) return null;
  return (
    <>
      <InvestmentsChart years={years} />
      <IncomeWithdrawalsAndSpendingChart years={years} />
    </>
  );
}

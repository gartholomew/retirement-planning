import { useTheme } from "@mui/material/styles";
import {
  totalTaxAndPayrollDeductions,
  type Projection,
  type ProjectionYear,
} from "@/engine";
import { householdTotal } from "@/ui/workspace/projectionCharts/householdTotal";
import { ProjectionChart } from "@/ui/workspace/projectionCharts/ProjectionChart";

/** Each projection year's pay and withdrawals, stacked by source, against its spending, tax and payroll deductions. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: draws no CPP; add it to the bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: draws no OAS; add it to the bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: draws no equity payout; add it to the
// bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: the line leaves out mortgage payments;
// add them to it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: the line leaves out prepayments; add
// them to it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: the line leaves out one-time costs; add
// them to it.
export function IncomeWithdrawalsAndSpendingChart({
  years,
}: Pick<Projection, "years">) {
  const { chart, text } = useTheme().vars.palette;
  return (
    <ProjectionChart
      title="Income, withdrawals and spending (today's dollars)"
      note={openingYearNote(years)}
      years={years}
      series={[
        {
          label: "Pay",
          drawnAs: "bar",
          color: chart.pay,
          amount: householdTotal(({ pay }) => pay),
        },
        {
          label: "RRSP/RRIF withdrawals",
          drawnAs: "bar",
          color: chart.rrsp,
          amount: householdTotal(({ rrsp }) => rrsp.withdrawals),
        },
        {
          label: "TFSA withdrawals",
          drawnAs: "bar",
          color: chart.tfsa,
          amount: householdTotal(({ tfsa }) => tfsa.withdrawals),
        },
        {
          label: "Non-registered withdrawals",
          drawnAs: "bar",
          color: chart.nonRegistered,
          amount: householdTotal(
            ({ nonRegistered }) => nonRegistered.withdrawals,
          ),
        },
        {
          label: "Spending, tax and deductions",
          drawnAs: "line",
          color: text.primary,
          amount: ({ spending, people }) =>
            spending + totalTaxAndPayrollDeductions(people),
        },
      ]}
    />
  );
}

/** Says which months a short opening year covers, since its amounts are lower than a whole year's. */
function openingYearNote([openingYear]: ProjectionYear[]) {
  if (!openingYear || openingYear.months === 12) return undefined;
  const { months } = openingYear;
  const year = String(openingYear.year);
  if (months === 1) return `${year} covers December only.`;
  const firstMonth = monthName.format(new Date(openingYear.year, 12 - months));
  return `${year} covers ${firstMonth} to December.`;
}

const monthName = new Intl.DateTimeFormat("en-CA", { month: "long" });

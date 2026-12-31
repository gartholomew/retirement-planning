import { useTheme } from "@mui/material/styles";
import type { Projection } from "@/engine";
import { householdTotal } from "@/ui/workspace/projectionCharts/householdTotal";
import { ProjectionChart } from "@/ui/workspace/projectionCharts/ProjectionChart";

/** Each projection year's income, stacked by source, against its spending. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: draws no CPP; add it to the bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: draws no OAS; add it to the bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/81): shortcut: draws no equity payout; add it to the
// bars.
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: the line leaves out mortgage payments;
// add them to it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/80): shortcut: the line leaves out prepayments; add
// them to it.
export function IncomeAndSpendingChart({ years }: Pick<Projection, "years">) {
  const { chart, text } = useTheme().vars.palette;
  return (
    <ProjectionChart
      title="Income and spending (today's dollars)"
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
          label: "Spending",
          drawnAs: "line",
          color: text.primary,
          amount: ({ spending }) => spending,
        },
      ]}
    />
  );
}

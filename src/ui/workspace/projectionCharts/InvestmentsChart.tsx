import { useTheme } from "@mui/material/styles";
import type { Projection } from "@/engine";
import { householdTotal } from "@/ui/workspace/projectionCharts/householdTotal";
import { ProjectionChart } from "@/ui/workspace/projectionCharts/ProjectionChart";

/** The household's investments at the end of each projection year, stacked by kind of account. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: draws no mortgage; draw the mortgage
// owed as a line, for a household that has one.
// TODO(https://github.com/gartholomew/retirement-planning/issues/87): shortcut: draws no baseline; draw the baseline's
// total investments as a dashed line.
export function InvestmentsChart({ years }: Pick<Projection, "years">) {
  const { chart } = useTheme().vars.palette;
  return (
    <ProjectionChart
      title="Investments (today's dollars)"
      years={years}
      series={[
        {
          label: "RRSP/RRIF",
          drawnAs: "area",
          color: chart.rrsp,
          amount: householdTotal(({ rrsp }) => rrsp.end),
        },
        {
          label: "TFSA",
          drawnAs: "area",
          color: chart.tfsa,
          amount: householdTotal(({ tfsa }) => tfsa.end),
        },
        {
          label: "Non-registered",
          drawnAs: "area",
          color: chart.nonRegistered,
          amount: householdTotal(({ nonRegistered }) => nonRegistered.end),
        },
      ]}
    />
  );
}

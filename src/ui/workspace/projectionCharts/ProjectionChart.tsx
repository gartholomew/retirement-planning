import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { barClasses, BarPlot, FocusedBar } from "@mui/x-charts/BarChart";
import { ChartsAxis } from "@mui/x-charts/ChartsAxis";
import { ChartsAxisHighlight } from "@mui/x-charts/ChartsAxisHighlight";
import { ChartsDataProvider } from "@mui/x-charts/ChartsDataProvider";
import { labelMarkClasses } from "@mui/x-charts/ChartsLabel";
import { ChartsLegend } from "@mui/x-charts/ChartsLegend";
import {
  ChartsSurface,
  chartsSurfaceClasses,
} from "@mui/x-charts/ChartsSurface";
import { ChartsTooltip } from "@mui/x-charts/ChartsTooltip";
import { ChartsWrapper } from "@mui/x-charts/ChartsWrapper";
import {
  AreaPlot,
  FocusedLineMark,
  lineClasses,
  LinePlot,
} from "@mui/x-charts/LineChart";
import type { AllSeriesType } from "@mui/x-charts/models";
import { useId } from "react";
import type { ProjectionYear } from "@/engine";
import { dollarFormat, dollarsToNearest100 } from "@/ui/dollarFormat";
import { useIsPhone } from "@/ui/useIsPhone";
import { inTodaysDollars } from "@/ui/workspace/inTodaysDollars";
import { visuallyHidden } from "@/ui/workspace/visuallyHidden";

/** Yearly amounts from a projection as a chart in today's dollars, with a table of them for screen readers. */
export function ProjectionChart({
  title,
  note,
  years,
  series,
}: {
  title: string;
  /** Shows under the chart. */
  note?: string | undefined;
  years: ProjectionYear[];
  series: ProjectionChartSeries[];
}) {
  const titleId = useId();
  // Side by side, labels every fifth year take about 6 pixels a year, more than a phone has. Beside the levers, the
  // narrowest wider window has room for about 70 years.
  const isPhone = useIsPhone();
  const areYearLabelsSlanted = isPhone || years.length > 70;
  const paperColor = useTheme().vars.palette.background.paper;
  const areaSeriesIds = new Set(
    series
      .filter(({ drawnAs }) => drawnAs === "area")
      .map(({ label }) => label),
  );
  return (
    <Card component="section" aria-labelledby={titleId}>
      <CardContent>
        <Typography id={titleId} variant="h6" component="h2" gutterBottom>
          {title}
        </Typography>
        <ChartsDataProvider
          height={300}
          margin={{ left: 0, right: 8, top: 16, bottom: 0 }}
          xAxis={[
            {
              data: years.map(({ year }) => year),
              scaleType: series.some(({ drawnAs }) => drawnAs === "bar")
                ? "band"
                : "point",
              valueFormatter: String,
              // MUI's default height is too short for the theme's font, and leaves the labels out.
              height: "auto",
              // MUI counts slanted labels as closer than they look, and would drop every second one.
              ...(areYearLabelsSlanted && {
                tickLabelStyle: { angle: -45 },
                tickLabelInterval: () => true,
              }),
              tickInterval: (year: number) => year % 5 === 0,
            },
          ]}
          yAxis={[
            {
              valueFormatter: (amount: number) => axisDollars.format(amount),
              width: "auto",
            },
          ]}
          series={series.map((chartSeries) => muiSeriesOf(chartSeries, years))}
        >
          <ChartsWrapper
            sx={{
              // A thin paper-coloured line between stacked bars. Between stacked areas, LinePlot below draws it.
              [`& .${barClasses.element}`]: { stroke: paperColor },
              // MUI brightens areas, which would give an account another colour here than in the legend and on bars.
              [`& .${lineClasses.area}`]: { filter: "none" },
              // MUI shows nothing when the keyboard reaches a chart, until an arrow key picks a year.
              [`& .${chartsSurfaceClasses.root}:has(:focus-visible)`]: {
                outline: "2px solid",
                outlineColor: "primary.main",
                outlineOffset: 2,
              },
              // A longer dash than MUI's 16px for lines, in the legend and the tooltip.
              [`& .${labelMarkClasses.root}.${labelMarkClasses.line}`]: {
                width: 26,
              },
            }}
          >
            <ChartsLegend />
            <ChartsSurface>
              <AreaPlot />
              <BarPlot />
              <LinePlot
                slotProps={{
                  line: ({ seriesId }) =>
                    areaSeriesIds.has(seriesId)
                      ? { stroke: paperColor, strokeWidth: 1 }
                      : {},
                }}
              />
              <ChartsAxisHighlight x="line" />
              <FocusedBar />
              <FocusedLineMark />
              <ChartsAxis />
            </ChartsSurface>
            <ChartsTooltip trigger="axis" />
          </ChartsWrapper>
        </ChartsDataProvider>
        {note && (
          <Typography variant="body2" color="textSecondary">
            {note}
          </Typography>
        )}
        <Box sx={visuallyHidden}>
          <YearlyAmountsTable titleId={titleId} years={years} series={series} />
        </Box>
      </CardContent>
    </Card>
  );
}

/** A series as MUI's charts take it. */
function muiSeriesOf(
  chartSeries: ProjectionChartSeries,
  years: ProjectionYear[],
): AllSeriesType<"bar" | "line"> {
  const { label, drawnAs, color } = chartSeries;
  const sharedSeriesProps = {
    id: label,
    label,
    color,
    data: years.map((projectionYear) =>
      amountInTodaysDollars(chartSeries, projectionYear),
    ),
    valueFormatter: (value: number | null) =>
      value === null ? null : dollarsToNearest100.format(value),
  };
  if (drawnAs === "bar")
    return { ...sharedSeriesProps, type: "bar", stack: "bars" };
  // MUI's default curve would round the corners off a sudden change, such as at a retirement date.
  const lineSeries = {
    ...sharedSeriesProps,
    type: "line",
    curve: "linear",
  } as const;
  return drawnAs === "area"
    ? { ...lineSeries, area: true, stack: "areas", labelMarkType: "square" }
    : { ...lineSeries, labelMarkType: "line" };
}

/** Each year's amounts, one column for each series. */
function YearlyAmountsTable({
  titleId,
  years,
  series,
}: {
  titleId: string;
  years: ProjectionYear[];
  series: ProjectionChartSeries[];
}) {
  return (
    <table aria-labelledby={titleId}>
      <thead>
        <tr>
          <th scope="col">Year</th>
          {series.map(({ label }) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {years.map((projectionYear) => (
          <tr key={projectionYear.year}>
            <th scope="row">{projectionYear.year}</th>
            {series.map((chartSeries) => (
              <td key={chartSeries.label}>
                {dollarsToNearest100.format(
                  amountInTodaysDollars(chartSeries, projectionYear),
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const amountInTodaysDollars = (
  { amount }: ProjectionChartSeries,
  projectionYear: ProjectionYear,
) => inTodaysDollars(amount(projectionYear), projectionYear);

/** Yearly amounts to draw, and to list in the chart's table. */
interface ProjectionChartSeries {
  label: string;
  /** Areas stack on each other, and so do bars. */
  drawnAs: "area" | "bar" | "line";
  color: string;
  /** In future dollars. The chart shows it in today's dollars. */
  amount: (projectionYear: ProjectionYear) => number;
}

// Short amounts, such as $1.5M, that fit beside the chart.
const axisDollars = new Intl.NumberFormat("en-CA", {
  ...dollarFormat,
  notation: "compact",
  maximumFractionDigits: 1,
});

# Chart library for v1

Research primer for the charting part of the "Tech stack" ticket (#13). It compares chart libraries for a static, browser-only React 19 + TypeScript app that draws three kinds of chart from small data: account balances as stacked areas over decades with a mortgage balance line on top, yearly income by source as stacked bars against a spending line, and 2 to 4 scenarios side by side. Each series has up to about 70 yearly points, and a chart has about 10 series.

Everything was checked on **2026-11-12**: npm registry metadata, GitHub repositories and releases, official documentation, and measurements I made myself (method in [How the numbers were made](#how-the-numbers-were-made)). Versions, release counts and sizes go stale quickly, so re-check any figure a decision rests on.

## Findings

1. **Recharts is the best fit for v1.** Its JSX components cover all three charts in one chart type (`ComposedChart` mixes stacked `Area`, stacked `Bar` and `Line`). A shared `syncId` keeps the tooltips of side-by-side scenario charts in step. Keyboard access is on by default, a finger drag moves the tooltip, and it is the most actively maintained charts-only project here. Its cost is the dependency tree: 29 runtime packages, including Redux Toolkit and Immer, and about 113 KiB gzipped (compressed, as sent over the network). That is twice Chart.js, but less than MUI X Charts or Plot in package count.
2. **MUI X Charts is a close second, but only if MUI is chosen as the component library.** Everything these charts need is in the free, MIT-licensed `@mui/x-charts`: stacked areas, lines, stacked bars, composition, tooltips, legends and keyboard navigation. Zoom and pan, export, and the heatmap, funnel and Sankey charts are in the paid Pro package; WebGL rendering, candlestick and map charts are in Premium. `@mui/material` is a required peer dependency (a package the app must install alongside it), so the package makes little sense without MUI. It has had three breaking major versions in 25 months (v7 March 2024, v8 April 2025, v9 April 2026), so agents trained on older versions tend to write names that no longer exist.
3. **Hand-drawn SVG with `d3-shape` and `d3-scale` is the minimum-dependency option**: 10 small packages from the D3 project and about 15 KiB gzipped. SVG (Scalable Vector Graphics) is the browser's vector drawing format, styled with CSS like other page elements. The chart code itself is short and easy to read. The cost is that tooltips, touch handling, keyboard access, legends and resizing all become code the project writes, reviews and tests.
4. **Canvas libraries are a poor fit here.** A canvas is a bitmap the library paints with JavaScript. CSS cannot style it, and screen readers see nothing inside it. Chart.js has the smallest dependency tree (3 packages with `react-chartjs-2`) and works with touch by default. However, its own accessibility guidance comes down to adding an `aria-label` or fallback text to the canvas yourself, and dark mode means re-setting colours in JavaScript. Data this small gains nothing from canvas speed.
5. **Observable Plot writes the most concise chart code**, and its facets draw small multiples (a row of small, identically scaled charts) from a single mark. It is not a React library, though: it builds DOM nodes that you mount from an effect. It has no keyboard support, and its release cadence is slow (0.6.17 in February 2025, then nothing until 0.6.18 in November 2026). It pulls in all of D3, 42 packages.
6. **Nivo, ECharts, AG Charts, uPlot and visx are not recommended.**
   - Nivo has published nothing since 0.99.0 in May 2025, and its stacking applies to every series, so the mortgage line would be stacked too.
   - ECharts and AG Charts weigh 178 KiB and 238 KiB gzipped even when trimmed to a line chart.
   - The released uPlot (1.6.32) does not stack series at all. It is canvas-only and has no accessibility features.
   - visx is a set of D3 primitives wrapped as React components, so it is little better than hand-drawn SVG and costs 31 packages.
7. **Every option should ship a data table.** With about 70 rows, a table of the yearly values (shown on request, or visually hidden) is a better screen-reader experience than any library's chart navigation. It also covers the libraries that offer no keyboard access.
8. **Pairing with component libraries:**
   - shadcn/ui's chart component is Recharts v3.
   - `@mantine/charts` is built on Recharts (it lists `recharts >=3.2.1` as a peer dependency).
   - MUI X Charts needs MUI.
   - Recharts, Plot, Chart.js and hand-drawn SVG work with any component library or none.

   So choosing Recharts holds up whichever component library the sibling research picks.

## Comparison

Sizes are the gzipped JavaScript for a minimal "stacked areas plus a line, with axes, tooltip and legend" chart, with React excluded. Package counts are the transitive runtime packages that npm installs beyond React. Type-only `@types/*` packages are not counted; with them, Recharts is 39 and MUI X with Emotion is 113. "Releases" counts stable npm versions published in 2026 up to the check date.

| Option | Licence | Draws with | Chart code | Phone tooltips | Keyboard and screen reader | Dark mode and theming | KiB gzip | Packages | Latest release, 2026 releases | Pairs with |
|---|---|---|---|---|---|---|---|---|---|---|
| **Recharts** 3.10.1 | MIT | SVG | JSX children, one per series; short | Yes: finger drag moves the tooltip | Arrow-key layer on by default; VoiceOver users must turn QuickNav off | Colours are strings, so CSS variables work; theme API experimental | 113 | 29 | 2026-07-25 (3.11 canaries to 2026-11-03), 8 | Anything; base of shadcn/ui and Mantine charts |
| **MUI X Charts** 9.17.0 (Community) | MIT; Pro and Premium are commercial | SVG (WebGL in Premium) | One props object for simple charts; composition for mixed bar and line | Yes: tooltip sits 64 px above the finger | Keyboard on by default (marked "under development"); screen-reader descriptions | Follows the MUI theme; `colors` callback gets the mode | 149 alone; 100 if MUI is already used | 97 alone (with Emotion); 22 more if MUI is already used | 2026-10-30, 35 | MUI only (`@mui/material` is a required peer) |
| **Observable Plot** 0.6.19 | ISC | SVG | Shortest: a few marks; facets give small multiples | Tap shows the nearest point; it stays until the next tap | ARIA labels only; no keyboard | `currentColor` defaults; `light-dark()` since 0.6.18 | 94 | 42 | 2026-11-05, 2 (after a 21-month gap) | Anything (mounted imperatively) |
| **Chart.js** 4.6.1 + react-chartjs-2 5.3.1 | MIT | Canvas | Nested options object; stacking settings are spread across datasets and scales | Yes: touch events on by default | None built in; you add `aria-label` or fallback text | JavaScript colours; re-read CSS variables on theme change | 59 | 3 | 2026-10-22, 1 (wrapper: 2025-10-27, 0) | Anything |
| **Hand-drawn SVG** + d3-shape, d3-scale | ISC | SVG | Plainest code, but the most of it | Write it yourself | Write it yourself | Plain CSS | 15 (0 without d3) | 10 (0 without d3) | d3-shape 2026-11-03 | Anything |
| visx 4.0.0 (low-level) | MIT | SVG | Primitives; like hand-drawn | Helpers only | None built in | Plain CSS | 26 | 31 | 2026-06-11, 1 (previous: 2024-11) | Anything |
| Nivo 0.99.0 | MIT | SVG or canvas | Props object | Not checked | Not checked | Theme object | 107 | 37 | 2025-05-23, 0 | Anything |
| ECharts 6.1.0 | Apache-2.0 | Canvas or SVG | Large options object | Not checked | Auto-generated description and patterns; no keyboard documented | Built-in dark theme; switchable since 6.0 | 178 | 3 (6 with React wrapper) | 2026-05-19, 1 | Anything |
| uPlot 1.6.32 | MIT | Canvas | Options plus plugins; no stacking in the released version | Not checked | None documented | JavaScript colours | 25 | 2 | 2025-03-14, 0 | Anything |
| AG Charts Community 14.3.0 | MIT (Enterprise is commercial) | Canvas | Options object | Not checked | Not checked | Built-in themes (not checked) | 238 | 5 | 2026-11-04, 12 | Anything |

## Recommendation

**Use Recharts 3 for v1.** Pin an exact version and keep chart components thin, so that they only map engine output to series.

1. **It covers the three charts natively.** Balances are `<Area stackId>` children plus a `<Line>`, and income is `<Bar stackId>` children plus a `<Line>`, both inside `ComposedChart`. For scenarios, render 2 to 4 charts in a CSS grid with one `syncId`, so hovering a year in one chart shows that year in all of them. No custom layers or second library are needed.
2. **The code is easy to review.** Each series is one JSX line inside the chart, so the reviewer reads React rather than a nested configuration object (Chart.js, ECharts) or imperative DOM code inside `useEffect` (Plot, a raw ECharts instance).
3. **The phone and accessibility basics are built in.** The `responsive` prop (Recharts 3.3 and later) sizes the chart from CSS `width` and `aspectRatio`. A finger drag scrubs the axis tooltip. Arrow keys move the tooltip once the chart has focus. Because the chart is SVG, colours given as `var(--chart-1)` follow the page's light or dark CSS variables, which is how shadcn/ui themes it.
4. **It does not depend on the component-library decision.** It works alone, beside MUI, and underneath shadcn/ui and Mantine's chart components. It is also the most active charts-only repository here (603 commits in the last six months; the MUI X monorepo is busier but also holds the data grid and pickers) and by far the most used (65 million npm downloads in the week checked), which gives coding agents the most examples to learn from.

The cost to count is the supply chain: 29 runtime packages, including `@reduxjs/toolkit`, `immer`, `react-redux`, `reselect`, `es-toolkit`, `decimal.js-light`, `victory-vendor` and ten `d3-*` modules, and about 113 KiB gzipped. That is twice Chart.js and seven times hand-drawn SVG with D3. Pinning the version and reviewing lockfile changes keeps that surface visible.

**Choose differently if:**

- **The component-library research picks MUI, and one theme across UI and charts matters more than churn.** Then use MUI X Charts Community. Nothing in v1 needs Pro. On top of MUI it adds 22 packages and about 100 KiB gzipped, close to Recharts, and keyboard navigation is on by default. Expect renames at each yearly major version.
- **The owner decides dependency count outweighs review effort.** Then hand-draw SVG with `d3-shape` (stacking, area and line paths) and `d3-scale` (scales and "nice" ticks). As an estimate, not a measurement, three chart components with a shared tooltip, legend and resize hook come to a few hundred lines of project code. That code needs the review effort that would otherwise go to a library.

If the prototype is built before this is settled, try the balances chart in Recharts on a real phone first. The touch behaviour on tap, as opposed to drag, is the one claim here I could not test.

## Terms

- **SVG** and **canvas**: see findings 3 and 4. SVG elements are in the page's document tree (the DOM), so CSS, `currentColor` and ARIA attributes reach them. A canvas is a single bitmap.
- **Runtime dependency**: a package whose code can end up in the shipped bundle or run in the browser, as opposed to a build-only tool. **Transitive** dependencies are the dependencies of dependencies.
- **Peer dependency**: a package that a library expects the app to install, such as React. A *required* peer is installed automatically by npm 7 and later.
- **Tree-shaking**: the bundler drops code that is never imported, so importing one chart type can cost less than the whole library.
- **gzip size**: the compressed size that crosses the network. It is roughly a third of the minified size for JavaScript.
- **Small multiples**: several small charts with the same scales, laid out side by side for comparison.

## How the numbers were made

- **Versions, licences, dependencies and release dates** come from the npm registry (`npm view <pkg> version license dependencies peerDependencies time`).
- **Transitive package counts** come from resolving a lockfile only (`npm install --package-lock-only --ignore-scripts`) for `react@19 react-dom@19 <library>` and counting the entries other than `react`, `react-dom` and `scheduler`. Required peers are included, which is why `@mui/x-charts` pulls in `@mui/material`. MUI's styling engine, Emotion, is an *optional* peer, but Material UI uses it by default, so the MUI X counts are given both with and without it.
- **Bundle sizes** come from bundling a minimal entry per library with esbuild 0.28.2: `--bundle --minify --format=esm`, `NODE_ENV=production`, and `react`, `react-dom` and `react/jsx-runtime` external. The output was gzipped at level 9. Each entry imports what a stacked-area-plus-line chart with axes, tooltip and legend needs (Chart.js entries register only those parts). The MUI X "already using MUI" figure also marks `@mui/material`, `@mui/system`, `@mui/utils` and `@emotion/*` external. A real app with bar charts too would be a little larger for every library.
- **Repository activity** is the number of commits on the default branch from 2026-05-12 to 2026-11-12, from the GitHub API. For MUI X this counts the whole MUI X monorepo, not only charts.
- **Downloads** are npm downloads for 2026-11-04 to 2026-11-10 ([npm downloads API](https://api.npmjs.org/downloads/point/2026-11-04:2026-11-10/recharts)).
- **The code sketches below** were type-checked with TypeScript 7.0.2 in strict mode against the installed packages. They were not rendered in a browser.

## Details

The sketches share this invented data shape: one row per projection year, with no real figures.

```ts
export type YearRow = { year: number; rrsp: number; tfsa: number; nonRegistered: number; mortgage: number };
export const accounts = [
  { key: "rrsp", label: "RRSP" },
  { key: "tfsa", label: "TFSA" },
  { key: "nonRegistered", label: "Non-registered" },
] as const;
export const cad = (v: number) =>
  v.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
```

### Recharts

**Status.** 3.10.1 was published 2026-07-25, and 3.11.0 canaries ran through 2026-11-03 ([releases](https://github.com/recharts/recharts/releases)). There were 18 stable releases in 2025 and 8 in 2026. The repo has 27.7k stars. Version 3.0 (June 2025) moved the internal state to Redux Toolkit, which explains the dependency list. 2.15.0 depended on `lodash`, `react-smooth`, `recharts-scale` and five others, but not on Redux; 3.10.1 lists `@reduxjs/toolkit`, `react-redux`, `immer` and `reselect` (`npm view recharts@<version> dependencies`). React 16.8 to 19 is accepted as a peer, along with matching `react-is` and `react-dom`.

**Sketch: balances.**

```tsx
import { Area, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from "recharts";

export function BalancesChart({ years }: { years: YearRow[] }) {
  return (
    <ComposedChart responsive data={years} style={{ width: "100%", aspectRatio: 1.6 }}>
      <XAxis dataKey="year" />
      <YAxis tickFormatter={cad} width="auto" />
      <Tooltip formatter={(v) => cad(Number(v))} />
      <Legend />
      {accounts.map((a, i) => (
        <Area key={a.key} dataKey={a.key} name={a.label} stackId="accounts"
          fill={`var(--chart-${i + 1})`} stroke={`var(--chart-${i + 1})`} />
      ))}
      <Line dataKey="mortgage" name="Mortgage" stroke="var(--chart-line)" dot={false} />
    </ComposedChart>
  );
}
```

For the income chart, swap the `Area`s for `<Bar dataKey=… stackId="income" />` and the mortgage for a spending `Line`. To link scenario charts, add `syncId="scenarios"` to each one ([`syncId` prop documentation in the type definitions](https://github.com/recharts/recharts/blob/main/src/util/types.ts)).

**Responsive.** The `responsive` prop listens to container size changes. It "is only available in Recharts 3.3 and later". The older `ResponsiveContainer` wrapper still works, but its parent must have a defined size ([sizing guide](https://recharts.github.io/en-US/guide/sizes/)).

**Touch.** The chart wrapper handles `touchmove` itself. Its source notes that touch has no enter and leave events, so it finds the touched element with `document.elementFromPoint`, and for axis tooltips it sets the active index from the finger position (`es6/chart/RechartsWrapper.js` and `es6/state/touchEventsMiddleware.js` in the 3.10.1 package). I did not check on a device whether a single tap, as opposed to a drag, shows the tooltip.

**Accessibility.** `accessibilityLayer` defaults to `true` in 3.x (type definitions in 3.10.1: "Turn on accessibility support for keyboard-only and screen reader users. @defaultValue true"). With it, "the points become navigable with the arrow keys", and the chart gets `role="application"` so that JAWS and NVDA switch to forms mode. VoiceOver users must turn QuickNav off first ([Recharts and accessibility wiki](https://github.com/recharts/recharts/wiki/Recharts-and-accessibility), last edited 2024-06-17). Mantine documents the same behaviour for its Recharts-based charts: "the chart surface is focusable … the arrow keys move the active tooltip point-by-point" ([Mantine charts getting started](https://github.com/mantinedev/mantine/blob/master/apps/mantine.dev/src/pages/charts/getting-started.mdx)).

**Theming.** Fills and strokes are plain strings passed to SVG, so CSS variables work. shadcn/ui defines `--chart-1`, `--chart-2` and so on in `:root` and `.dark`, and refers to them as `var(--color-KEY)` ([shadcn/ui chart](https://ui.shadcn.com/docs/components/chart), which "now uses Recharts v3"). Recharts 3 also exports `RechartsThemeProvider`, `lightTheme` and `darkTheme`, but the theme type is marked `@experimental` and only covers grid styling in 3.10.1.

**Agents.** Recharts has the largest pool of examples by far: 64.7 million weekly downloads, against 16.6 million for Chart.js, and it is the base of shadcn/ui and Mantine charts. One risk is code written for Recharts 2 (`ResponsiveContainer` wrappers, props that 3.0 removed). TypeScript strict mode catches most of it.

### MUI X Charts

**Licence, precisely.** MUI's licensing page lists `@mui/x-charts` under Community, "MIT … free forever". It lists `@mui/x-charts-pro` under Pro and `@mui/x-charts-premium` under Premium, both commercial ([licensing](https://mui.com/x/introduction/licensing/)). The charts overview describes Community as "core chart types and building blocks like axes, legends, theming, tooltips, and highlights". It names funnel, heatmap and Sankey charts, zooming, panning and exporting as Pro, and WebGL rendering plus candlestick and OHLC charts as Premium ([charts overview](https://mui.com/x/react-charts/)). The published 9.17.0 packages agree:
- Pro adds `FunnelChart`, `Heatmap`, `SankeyChart`, `ChartsZoomSlider`, `ChartsToolbarPro` and `*Pro` variants of the line, bar, scatter, pie and radar charts.
- Premium adds `CandlestickChart`, `Map`, `RadialBarChart`, `RadialLineChart` and `ChartsWebGLLayer`.

Pro costs $299 and Premium $599 per developer per year ([pricing](https://mui.com/pricing/)). Without a key, a Pro or Premium component "displays a watermark and a console warning". Nothing these three charts need is paid. The only paid features that would be nice to have are zooming into a 70-year axis and image export.

**Status.** 9.17.0 was published 2026-10-30. There were 47 stable releases in 2025 and 35 in 2026, and majors appeared on 2024-03-22 (v7), 2025-04-17 (v8) and 2026-04-08 (v9). The v9 migration renamed the `Chart` prefix to `Charts` (`ChartContainer` became `ChartsContainer`), made series IDs strings that must be unique across types, and changed defaults such as `showMark` ([v8 to v9 migration](https://mui.com/x/migration/migration-charts-v8/)). The peer dependencies are React 17 to 19, `@mui/material` and `@mui/system` (^7.3 or ^9), and optionally Emotion.

**Sketch: balances.** A line chart with `area` and a shared `stack` draws the stacked areas. A series without `stack` or `area` is drawn as a plain line on the same axes.

```tsx
import { LineChart } from "@mui/x-charts/LineChart";

export function BalancesChart({ years }: { years: YearRow[] }) {
  return (
    <LineChart
      dataset={years}
      height={320}
      xAxis={[{ dataKey: "year", scaleType: "point", valueFormatter: String }]}
      yAxis={[{ valueFormatter: cad }]}
      series={[
        ...accounts.map((a) => ({ dataKey: a.key, label: a.label, area: true, stack: "accounts" })),
        { dataKey: "mortgage", label: "Mortgage" },
      ]}
    />
  );
}
```

Bars plus a line need composition: `ChartsContainer` with `type: "bar"` and `type: "line"` series, then `BarPlot`, `LinePlot`, `ChartsXAxis`, `ChartsYAxis`, `ChartsTooltip` and a legend as children ([composition](https://mui.com/x/react-charts/composition/)). That is about twice the length of the Recharts version. MUI X has no `syncId`. Linking scenario tooltips means lifting the controlled `tooltipAxis` or `highlightedAxis` props into shared state (props found in the 9.17.0 type definitions).

**Responsive and touch.** `ChartsContainer` "automatically adjusts its dimensions to fit the available space defined by the parent element", and the parent must have dimensions ([composition](https://mui.com/x/react-charts/composition/)). The tooltip uses pointer events. For a touch pointer it sits 64 px above the finger and flips to stay on screen (`ChartsTooltip/ChartsTooltipContainer.mjs` in 9.17.0). The docs do not cover touch.

**Accessibility.** MUI X aims at WCAG 2.2 AA, follows `prefers-reduced-motion`, and turns keyboard navigation on by default for line, bar and other charts: arrow keys, Home and End, Page Up and Page Down. Screen readers get localised descriptions of the focused item. The feature is "under development" and its visuals may change in minor releases ([accessibility](https://mui.com/x/react-charts/accessibility/)).

**Theming.** The charts use the MUI theme. The documented dark-mode hook is the `colors` prop, which accepts a callback that receives `'light'` or `'dark'` ([styling](https://mui.com/x/react-charts/styling/)).

**Agents.** MUI publishes [llms.txt](https://mui.com/x/llms.txt) indexes for the docs. Even so, because of the yearly renames, an agent's first draft is likely to use some v7 or v8 names. Type errors catch these, but they cost review rounds.

**Without MUI.** The package still installs `@mui/material` as a required peer. Bundled alone, the chart costs 149 KiB gzipped and 97 packages with Emotion, which is more than Recharts on both counts.

### Observable Plot

**Status.** 0.6.19 was published 2026-11-05, two days after 0.6.18. The release before that was 0.6.17, on 2025-02-14 ([releases](https://github.com/observablehq/plot/releases)). There have been 15 commits in six months. It is still pre-1.0, under the ISC licence, and depends on all of `d3`. Of D3's transitive packages, `commander`, `iconv-lite` and `rw` come from D3's CSV module and are installed but not bundled. 0.6.18 added a `line` option to the area mark, `light-dark()` colour support, and "pointer tips exclusive by default", and switched distribution to a single ES module bundle ([0.6.18 notes](https://github.com/observablehq/plot/releases/tag/v0.6.18)).

**Sketch: balances.** Plot stacks "long" data (one row per year per account), so the rows are reshaped first.

```tsx
import * as Plot from "@observablehq/plot";
import { useEffect, useRef } from "react";

export function BalancesChart({ years, width }: { years: YearRow[]; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const long = years.flatMap((d) => accounts.map((a) => ({ year: d.year, account: a.label, balance: d[a.key] })));
    const chart = Plot.plot({
      width,
      color: { legend: true },
      y: { grid: true, tickFormat: "$~s" },
      marks: [
        Plot.areaY(long, { x: "year", y: "balance", fill: "account", tip: true }),
        Plot.lineY(years, { x: "year", y: "mortgage", stroke: "currentColor", tip: true }),
        Plot.ruleY([0]),
      ],
    });
    ref.current?.append(chart);
    return () => chart.remove();
  }, [years, width]);
  return <div ref={ref} />;
}
```

The chart description itself is the shortest of any option here. Adding `fx: "scenario"` to the area mark draws one panel per scenario. The React wrapper is the documented pattern: "use useRef to get a reference to a DOM element, and then useEffect to generate and insert your plot", with an SSR alternative through a virtual `document` ([getting started: Plot in React](https://github.com/observablehq/plot/blob/main/docs/getting-started.md)). The legend and tooltip are Plot's own DOM, not React components.

**Responsive.** The default width is 640 with `max-width: 100%`. The chart therefore shrinks on a phone, and its text shrinks with it. To redraw at the real width, measure the container (for example with a `ResizeObserver`) and pass `width` ([plot options](https://github.com/observablehq/plot/blob/main/docs/features/plots.md)).

**Touch.** The pointer transform listens to `pointerenter`, `pointermove`, `pointerdown` and `pointerleave`, and ignores `pointerleave` for non-mouse pointers. A tap therefore shows the nearest point's tip, and the tip stays until the next tap (`src/interactions/pointer.js`). The default tip shows one point. A whole-year breakdown across accounts needs a custom `Plot.tip` with a `title` function.

**Accessibility.** The root SVG takes `ariaLabel` and `ariaDescription`, marks get automatic `aria-label`s such as "y-axis tick", and per-datum labels are possible ([accessibility](https://github.com/observablehq/plot/blob/main/docs/features/accessibility.md)). No keyboard interaction is documented.

**Theming.** "Plot's marks and axes default to currentColor", so they inherit the page's text colour in dark mode ([plot options](https://github.com/observablehq/plot/blob/main/docs/features/plots.md)).

### Chart.js (with or without react-chartjs-2)

**Status.** Chart.js 4.6.0 and 4.6.1 were released on 2026-10-22, the first release since 4.5.1 in October 2025 ([releases](https://github.com/chartjs/Chart.js/releases)). The only runtime dependency is `@kurkle/color`. `react-chartjs-2` 5.3.1 (2025-10-27) is a thin wrapper with React 16.8 to 19 as peers, and its repo had 1 commit in six months. Without the wrapper, Chart.js takes about 10 lines of `useEffect` with `new Chart(canvas, config)` and `chart.destroy()`.

**Sketch: balances.** Stacking is set in two places: `stacked: true` on the y scale, plus a `stack` group per dataset. The mortgage goes in its own group so that it is not stacked onto the accounts, and `fill: "stack"` fills each area down to the one below it ([area fill modes](https://github.com/chartjs/Chart.js/blob/master/docs/charts/area.md), [line `stack` option](https://github.com/chartjs/Chart.js/blob/master/docs/charts/line.md)).

```tsx
import { CategoryScale, Chart, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip } from "chart.js";
import { Line } from "react-chartjs-2";

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend);

export function BalancesChart({ years, colours }: { years: YearRow[]; colours: string[] }) {
  return (
    <Line
      aria-label="Account balances and mortgage by year" role="img"
      data={{
        labels: years.map((d) => d.year),
        datasets: [
          ...accounts.map((a, i) => ({
            label: a.label, data: years.map((d) => d[a.key]),
            stack: "accounts", fill: "stack", backgroundColor: colours[i], pointRadius: 0,
          })),
          { label: "Mortgage", data: years.map((d) => d.mortgage), stack: "mortgage", fill: false, pointRadius: 0 },
        ],
      }}
      options={{
        interaction: { mode: "index", intersect: false },
        scales: { y: { stacked: true, ticks: { callback: (v) => cad(Number(v)) } } },
      }}
    />
  );
}
```

**Touch, accessibility and theming.** The default `events` list is `mousemove`, `mouseout`, `click`, `touchstart` and `touchmove` (`dist/chunks/index.js` in 4.6.1), so tooltips work on a phone. On accessibility, the docs say it is "up to the user to create the canvas element in a way that is accessible", by adding `role` and `aria-label` or fallback content ([accessibility](https://www.chartjs.org/docs/latest/general/accessibility.html)). There is no keyboard access. Colours are JavaScript values painted to the canvas, so dark mode means reading CSS variables with `getComputedStyle` and updating the chart when the theme changes.

**Agents.** Chart.js has a large pool of examples, but it spans incompatible configuration formats. Version 3 removed the `scales.[x/y]Axes` arrays in favour of `options.scales.<id>` objects ([v3 migration](https://github.com/chartjs/Chart.js/blob/master/docs/migration/v3-migration.md)), and the tree-shaken build needs every controller and element registered. Both are common first-draft mistakes.

### Hand-drawn SVG (optionally with d3-shape and d3-scale)

`d3-shape` provides `stack()`, `area()` and `line()`, and `d3-scale` provides linear scales with "nice" ticks. Together they install 10 ISC-licensed packages, all from the D3 project. `d3-shape` 3.2.1 was published 2026-11-03.

```tsx
import { scaleLinear } from "d3-scale";
import { area, line, stack } from "d3-shape";

const W = 640, H = 320, M = { top: 8, right: 8, bottom: 24, left: 64 };

export function BalancesChart({ years }: { years: YearRow[] }) {
  const layers = stack<YearRow>().keys(accounts.map((a) => a.key))(years);
  const x = scaleLinear([years[0].year, years.at(-1)!.year], [M.left, W - M.right]);
  const yMax = Math.max(...layers.at(-1)!.map((p) => p[1]), ...years.map((d) => d.mortgage));
  const y = scaleLinear([0, yMax], [H - M.bottom, M.top]).nice();
  const band = area<(typeof layers)[number][number]>().x((p) => x(p.data.year)).y0((p) => y(p[0])).y1((p) => y(p[1]));
  const mortgage = line<YearRow>().x((d) => x(d.year)).y((d) => y(d.mortgage));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Account balances and mortgage by year">
      {layers.map((l, i) => <path key={l.key} d={band(l) ?? ""} fill={`var(--chart-${i + 1})`} />)}
      <path d={mortgage(years) ?? ""} fill="none" stroke="currentColor" strokeWidth={2} />
      {y.ticks(5).map((t) => <text key={t} x={M.left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle">{cad(t)}</text>)}
      {x.ticks(7).map((t) => <text key={t} x={x(t)} y={H - 6} textAnchor="middle">{t}</text>)}
    </svg>
  );
}
```

This is about as long as the Chart.js sketch, but it has no tooltip, legend, gridlines or resize handling yet. Each of those is ordinary React and pointer-event code: a `pointermove` handler that maps the x position to a year, a positioned `<div>`, a `ResizeObserver`, and arrow keys on a focusable `<svg tabIndex={0}>`. Those parts are where agent-written code tends to go subtly wrong, on details like touch scrolling against scrubbing, tooltip clamping at the edges and focus styles. They then need tests and careful review. Without D3, stacking and ticks are about 20 more lines; the 0.4 KiB no-library figure in the table is for paths only.

### visx

visx 4.0.0 (2026-06-11) added React 19 to its peers, after 19 months without a release ([v4.0.0 notes](https://github.com/airbnb/visx/releases/tag/v4.0.0)). The low-level packages (`@visx/shape`, `scale`, `axis`, `tooltip`, `responsive`) wrap the same D3 functions as React components and hooks: `AreaStack`, `LinePath`, `useTooltip`, `ParentSize`. You still assemble tooltips, legends, keyboard access and touch yourself, at 26 KiB and 31 packages, compared with 15 KiB and 10 packages for D3 directly. The higher-level `@visx/xychart` adds animation through `@react-spring/web` and comes to 49 packages.

### Others considered

- **Nivo** 0.99.0, published 2025-05-23, is the latest release; the repo had 10 commits in six months, the last on 2026-07-21. Stacking is a property of the y scale (`yScale: { stacked: true }`), so it applies to every series, and a mortgage line would need a custom layer. It comes to 107 KiB and 37 packages.
- **Apache ECharts** 6.1.0 (2026-05-19) has a built-in dark theme, and "dynamically registering and switching themes" arrived in 6.0 ([6.0.0 notes](https://github.com/apache/echarts/releases/tag/6.0.0)). Its `aria` option generates a text description and decal patterns, but "must be turned on" and needs `AriaComponent` imported ([aria guide](https://echarts.apache.org/handbook/en/best-practices/aria/)). It uses one large options object and is 178 KiB tree-shaken.
- **uPlot** 1.6.32 (2025-03-14) is canvas-only. Its released README lists "No stacked series" as a non-feature. The unreleased default branch adds `opts.stack.groups` ([README at 1.6.32](https://github.com/leeoniya/uPlot/blob/1.6.32/README.md)). It is a time-series tool built for speed this data does not need.
- **AG Charts Community** 14.3.0 is MIT and actively released (12 releases in 2026), but its canvas bundle came to 238 KiB gzipped.
- **Victory** 38.1.0 (released 2026-11-12) installs 47 packages for the umbrella package. I did not evaluate it further.
- **Unovis** installs 65 runtime packages (96 with `@types`) through `@unovis/ts`, including map and graph libraries such as `maplibre-gl`, `leaflet` and `three`.
- **Mantine Charts** is a set of Recharts components styled for Mantine (`recharts >=3.2.1` is a peer). It is a pairing for Recharts rather than a separate option.

### Pairing with a component library

- **MUI**:
  - MUI X Charts shares MUI's theme, typography and installed packages.
  - Recharts also works beside MUI. Pass theme colours as CSS variables (MUI's `cssVariables` theme option exposes them) or read them from `useTheme()`.
  - Plot and hand-drawn SVG take colours from CSS the same way.
- **Mantine**: `@mantine/charts` wraps Recharts, so the choice and its dependency cost are the same.
- **shadcn/ui**: the chart component is Recharts v3 source copied into the repo, with `ChartContainer`, `ChartTooltip` and CSS-variable colours.
- **No component library, or a minimal one**: Recharts, Plot, Chart.js and hand-drawn SVG all work. MUI X Charts does not make sense, because it brings `@mui/material` anyway.

### Not verified

- Tap-to-show tooltip behaviour on a real phone, for every library; only the source code was read.
- How well screen readers announce each library's keyboard mode. The claims above come from each project's docs or wiki.
- Touch tooltips for Nivo, ECharts, uPlot and AG Charts, and accessibility for Nivo and AG Charts. I did not check these because those libraries were ruled out on other grounds.
- The sketches compile under strict TypeScript 7.0.2, but they were not rendered.
- The sizes come from my minimal entries. Other bundlers or extra chart types will shift them somewhat, but probably not their order.

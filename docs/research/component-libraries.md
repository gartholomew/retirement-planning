# React component libraries for v1

Research primer for the component-library part of the Tech stack ticket (#13). The question: which React component library v1 should use, so the project does not hand-roll its own components and styles. Already decided: TypeScript (strict), React 19, Vite, Vitest, and a pure-TypeScript projection engine kept apart from the UI. Every version, price and count below was checked on **2026-11-12** against the npm registry, the GitHub API and each project's own documentation. Release cadence and versions go stale quickly, so re-check anything a decision depends on.

Some terms used below:

- A **component library** ships ready-made, styled UI controls (inputs, tabs, dialogs, tables). A **headless** (or unstyled) library ships behaviour and accessibility only, and the project writes all the styling.
- **CSS-in-JS** generates CSS from JavaScript. A **runtime** CSS-in-JS library (Emotion, `@ant-design/cssinjs`, Griffel by default) does that work in the browser while the page runs. A **zero-runtime** approach ships plain `.css` files that the browser loads like any stylesheet.
- **Tailwind CSS** is a build-time tool that generates CSS from utility class names written in the markup (`className="px-2 text-sm"`). It adds nothing to the browser bundle beyond the generated CSS.
- **Installed packages** means every npm package that lands in `node_modules` for the library, direct and transitive, excluding `react`, `react-dom` and `scheduler`. **Bundled** means code that actually reaches the browser. The two differ: a package can be installed (a supply-chain risk at install and build time) without ever being shipped to the page.
- **WAI-ARIA** is the W3C specification for exposing roles and states to assistive technology. The **ARIA Authoring Practices Guide (APG)** describes the expected keyboard behaviour for each widget type.

## Findings

1. **Mantine 9 covers the app's needs with stock components and the smallest styled-library footprint.** It styles with plain CSS files (no CSS-in-JS, no Tailwind, PostCSS optional). Its `NumberInput` takes `prefix`, `suffix`, `thousandSeparator` and `decimalScale`, so currency and percentage fields need no custom code. Light, dark and "follow the system" colour schemes are built in. Everything is MIT and free, and core plus hooks install 20 packages. Its weak spots: `Table` is a plain styled table with no sorting or column pinning, Mantine requires React 19.2 or later, and one maintainer wrote 86% of the last year's commits.
2. **MUI (Material UI) 9, released 2026-04-08, still runs Emotion CSS-in-JS in the browser.** Removing Emotion is listed only as future work. MUI has no built-in number field: its docs give copy-in components built on Base UI's `NumberField`, which adds `@base-ui/react`. The free MUI X Data Grid caps pages at 100 rows, cannot turn pagination off, and keeps column pinning and resizing in Pro ($299 per developer per year). MUI with Emotion installs 79 packages, 44 of which arrive only through Emotion's Babel plugin and are never bundled.
3. **shadcn/ui now defaults to Base UI (since July 2026) and also supports Radix and React Aria.** It copies component source into the repo: about 950 lines for the ten components this app needs. Runtime dependencies are small (about 14 packages on Base UI), but the project then owns and reviews that code and adopts Tailwind. shadcn has no number-field component; Base UI's `NumberField`, which takes `Intl.NumberFormatOptions`, fills the gap.
4. **React Aria Components (Adobe) has the strongest accessibility and number-formatting story, but it is headless.** `NumberField` formats and parses with `Intl.NumberFormatOptions`, including currency and percent, in the user's locale. Since 1.17 (2026-04-14) it installs 13 packages. Every visual decision is project code. Adobe's styled layer, React Spectrum S2, loads its Adobe Clean font from `use.typekit.net` on every page view: a third-party request this project should not make.
5. **Chakra UI 3, Ant Design 6 and Fluent UI 9 each fall short on a criterion that matters here.** Chakra runs Emotion in the browser, installs 151 packages (Ark UI and Zag state machines plus Emotion), and needs `next-themes` for dark mode. Ant Design has the best free table and a solid `InputNumber`, but the sample screen cost the most bundle of any library (234 KB gzip over React), and it generates CSS at runtime unless `zeroRuntime` is turned on. Fluent has no layout components and its `SpinButton` leaves currency formatting to the app.
6. **Measured bundle cost for one identical sample screen** (tabs, text and number inputs, select, slider, switch, dialog, a small table, theme provider), gzip, over a React-only baseline of 67 KB: shadcn on Base UI 78 KB, Mantine 85 KB with per-component CSS (106 KB with its full stylesheet), MUI 93 KB with the Base UI number field its docs suggest (83 KB without), Fluent 97 KB, React Aria Components 101 KB, Chakra 125 KB, Ant Design 234 KB. MUI X Data Grid alone added 226 KB. The spread between the first five is small next to the 67 KB of React itself.
7. **PrimeReact 11 (2026-07-15) is no longer open source.** Its npm licence is "SEE LICENSE IN LICENSE.md": a PrimeTek licence that needs a licence key, renewed every year, even on the free Community tier. It is excluded.
8. **MUI, Mantine, Chakra, shadcn, Base UI, React Aria, React Spectrum, Ant Design and HeroUI all serve an `llms.txt` file for coding agents (Radix does not; Fluent was not checked), and MUI, Mantine, Chakra, shadcn, React Spectrum and HeroUI publish MCP servers.** The main hazard for agents is API churn between major versions, because training data mixes the old and new APIs: MUI v5→v9, Chakra v2→v3, Mantine v6→v7, and shadcn's Radix `asChild` versus Base UI `render` props.

## Comparison table

"Sample cost" is the measured gzip JS plus CSS for the sample screen, over the React baseline (see [Method](#method)). "2025 / 2026" counts stable npm releases in each year, up to 2026-11-12.

| Library (version, date) | Styling and its runtime cost | Number and currency input | Free table | Dark mode | Installed packages | Sample cost | Licence and paid tiers | Releases 2025 / 2026 |
|---|---|---|---|---|---|---|---|---|
| **Mantine** 9.8.0 (2026-11-09) | CSS modules shipped as `.css` files; zero runtime; PostCSS optional | `NumberInput`: prefix, suffix, thousand separator, decimal scale | `Table`: styled HTML table, sticky header; no sort or pinning | Built in, light/dark/auto | 20 | 85 KB (70 JS + 14 CSS) with per-component CSS; 106 KB with full `styles.css` | MIT; all free | 41 / 35 |
| **MUI** 9.5.0 (2026-10-09) | Emotion, runtime CSS-in-JS; CSS variables available | None built in; docs give a copy-in on Base UI `NumberField` | `Table` (plain); Data Grid MIT tier: 100 rows a page, no pinning | Built in (`colorSchemes`) | 79 (35 outside Emotion's Babel plugin tree) | 93 KB with Base UI number field; 83 KB without | MIT; MUI X Pro $299, Premium $599 per dev per year | 33 / 15 |
| **shadcn/ui** CLI 4.23.0 (2026-10-27), on Base UI 1.9.0 | Tailwind v4 (build time) plus copied source | None in shadcn; Base UI `NumberField` with `Intl` format | `Table` (styled HTML); Data Table recipe uses TanStack Table | CSS variables plus `.dark` class | about 14 runtime, plus 26 build-time for Tailwind | 78 KB (75 JS + 3 CSS) | MIT; all free | CLI 31 / 59; Base UI 1 / 9 |
| **React Aria Components** 1.22.1 (2026-10-09) | Unstyled; bring CSS or Tailwind | `NumberField` with `Intl` format, currency, percent, locale parsing | `Table`: sort, resize, selection, virtualisation | Yours to build | 13 | 101 KB (99 JS + 3 CSS) | Apache-2.0; all free | 13 / 10 |
| **React Spectrum S2** 1.8.2 (2026-10-15) | Build-time style macros (needs `unplugin-parcel-macros`) | `NumberField` (React Aria underneath) | `TableView` | Built in | 15 | not measured | Apache-2.0; loads fonts from Adobe's CDN | 14 / 12 |
| **Chakra UI** 3.38.0 (2026-11-03) | Emotion, runtime CSS-in-JS | `NumberInput` with `Intl` `formatOptions` | `Table`: styled HTML | Via `next-themes` (extra dependency) | 151 (106 without Emotion's Babel plugin) | 125 KB | MIT; all free | 51 / 9 |
| **Ant Design** 6.7.0 (2026-11-04) | `@ant-design/cssinjs`, runtime by default; `zeroRuntime` option since 6.0 | `InputNumber` with `formatter`/`parser` | `Table`: sort, filter, fixed columns, summary row, virtual | `theme.darkAlgorithm` | 65 | 234 KB | MIT; all free | 47 / 33 |
| **Fluent UI** 9.75.2 (2026-11-10) | Griffel atomic CSS-in-JS, runtime by default; optional build-time transform | `SpinButton`; formatting via a manual `displayValue` string | `Table` and `DataGrid` | `webDarkTheme` | 88 | 97 KB | MIT; all free | 48 / 25 |
| **HeroUI** 3.2.7 (2026-10-28) | Tailwind v4 on React Aria | `NumberField` (React Aria) | `Table` (React Aria) | Built in | 50 (34 without a stray peer chain) | not measured | Apache-2.0; all free | 21 / 17 |

All of them accept React 19 in their peer dependencies. Mantine requires `^19.2.0`, and S2 and HeroUI require React 19.

## Recommendation

**Use Mantine 9 for v1.** Keep **shadcn/ui on Base UI** as the fallback if the project later wants to own every component's source.

Reasons, in order of weight for this project:

1. **It answers the question as asked.** The goal is not to hand-roll components and styles. Mantine ships every control on the needs list, styled, as stock components: `NumberInput` for currency and percentages, `Select`, `Slider`, `Switch`, `SegmentedControl`, `Tabs`, `Modal`, `Table`, `AppShell` for the responsive shell, responsive style props, and built-in light, dark and auto colour schemes. `@mantine/dates` adds `YearPickerInput` if a plain `Select` of years is not enough. shadcn hands over source to own instead, and React Aria hands over behaviour to style.
2. **Least added tooling and runtime machinery.** Mantine styles are plain CSS files. There is no Emotion running in the browser (MUI, Chakra), no runtime CSS generation (Ant Design, Fluent), and no Tailwind, and PostCSS is optional. That leaves Vite's defaults alone.
3. **Small, auditable dependency tree.** Core plus hooks is 20 installed packages, none of them build tooling (two, `type-fest` and `tagged-tag`, are TypeScript types only). MUI is 79, Chakra 151 and Fluent 88. Only the headless options (Base UI 9, React Aria 13) are smaller, and they leave the styling to the project.
4. **Short, reviewable call sites.** A Mantine field is one props-driven element, `<NumberInput label="Balance" prefix="$" thousandSeparator="," decimalScale={2} />`, which reads at a glance in review. The component internals stay in `node_modules` rather than in the diff. With shadcn, about 950 lines of copied component code and long Tailwind class strings become project code to review.
5. **Everything is free.** There is no Pro tier to bump into, unlike MUI X Data Grid, where pinning the ledger's year column needs a paid licence.

Costs to accept with Mantine:

- **Bus factor.** One maintainer authored 1,673 of the 1,936 commits in the year to 2026-11-12 (86%). The cadence is high (35 stable releases in 2026), but continuity rests on few people.
- **The ledger table is plain.** Sticky first column, numeric alignment and horizontal scroll on a phone are a few lines of CSS on `Table`. Sorting or virtualisation would need `mantine-datatable` (9.7.5, tracks Mantine 9) or TanStack Table. A 60-row year-by-year ledger needs neither.
- **The full stylesheet is 36 KB gzip.** Importing per-component CSS files instead cut it to 14 KB for the sample screen, at the cost of keeping a list of imports in the right order.
- **React 19.2 is the floor.** That is compatible with the decision already made.
- **`NumberInput` returns `number | string`.** Empty is `''`, and values beyond `Number.MAX_SAFE_INTEGER` come back as strings. The form layer must normalise this before values reach the engine.

**Why not MUI, given the owner's experience with it?** Familiarity helps review, and MUI remains a workable choice. But for this app it brings Emotion in the browser, 79 installed packages, no stock number field (the documented route adds Base UI anyway), and a free Data Grid whose limits land on exactly the ledger use case. MUI X Charts is a real draw: an MIT chart library that matches the component theme. If the chart research favours it, using it alongside another component library still means installing Material UI: `@mui/x-charts` 9.17.0 declares `@mui/material` and `@mui/system` as required peer dependencies (Emotion is an optional peer, but it is Material UI's default styling engine).

**When shadcn/ui on Base UI would be the better pick:** if the smallest bundle (78 KB versus Mantine's 85 KB) and fewest bundled packages matter more than review volume, or if the owner wants Tailwind anyway. Its repository is the most-starred of the candidates (128,021 GitHub stars), and the component source lives in the repo where agents and reviewers can read it.

## Details

### Mantine 9

- **Version and cadence.** 9.0.0 shipped 2026-03-31 and 9.8.0 on 2026-11-09. There were 41 stable releases in 2025 and 35 in 2026 (npm registry). The 9.0 changelog lists breaking renames (`Collapse` `in` → `expanded`, `Grid` `gutter` → `gap`, default radius from 4 px to 8 px) and new packages (`@mantine/schedule`, `@mantine/mcp-server`) ([9.0.0 changelog](https://mantine.dev/changelog/9-0-0/)).
- **React.** "React 19.2+ for all `@mantine/*` packages" ([9.0.0 changelog](https://mantine.dev/changelog/9-0-0/)). Every `@mantine/*` package's peer dependency is `react: ^19.2.0` (npm).
- **Styling.** "All Mantine components use CSS modules for styling" ([CSS modules](https://mantine.dev/styles/css-modules/)). The library ships compiled CSS: a single `@mantine/core/styles.css` or one file per component as "a replacement for `@mantine/core/styles.css`", with dependent files imported first ([CSS files list](https://mantine.dev/styles/css-files-list/)). The PostCSS preset "is not required to use it, but is highly recommended" ([PostCSS preset](https://mantine.dev/styles/postcss-preset/)). The project can use the preset for `light-dark` and breakpoint mixins, or write plain CSS.
- **Number inputs.** `NumberInput` "is based on react-number-format". It supports `prefix`, `suffix`, `thousandSeparator`, `decimalScale`, `fixedDecimalScale`, `allowNegative`, `min`/`max` with `clampBehavior`, and `step`. Empty is `''`, and values beyond the safe-integer range are returned as strings. A BigInt mode exists ([NumberInput](https://mantine.dev/core/number-input/)).
- **Tables.** Core `Table` is a styled HTML table. Sorting and pagination come from community packages. `mantine-datatable` is current (9.7.5, peer `@mantine/core >=9.0`). `mantine-react-table`'s latest release (1.3.4, February 2025) still targets Mantine 6 (npm).
- **Accessibility.** Mantine says its components "follow WAI-ARIA accessibility guidelines". Interactive components are tested with axe (jest-axe) plus keyboard and focus unit tests, and manually with VoiceOver ([Mantine accessibility FAQ](https://mantine.dev/llms/q-are-mantine-components-accessible.md)).
- **Dependencies.** `@mantine/core` depends on `clsx`, `type-fest`, `@floating-ui/react`, `react-number-format` and `react-remove-scroll`. `@mantine/hooks` has none. That is 20 installed packages, and 64 with `@mantine/dates`, `@mantine/charts` (Recharts), `@mantine/form` and `dayjs` (npm, lockfile resolution).
- **Maintenance.** 31,938 GitHub stars and 44 open issues and PRs. One maintainer authored 86% of commits in the past year (GitHub API, 2026-11-12).
- **Pairings.** `@mantine/charts` wraps Recharts (peer `recharts >=3.2.1`). `@mantine/form` is Mantine's own form library, and it works with any form library through `value`/`onChange`. The sibling chart and form research should weigh these.
- **Agents.** Mantine publishes `llms.txt` and per-page Markdown, and `@mantine/mcp-server` is versioned with the library. v7 (December 2023) removed the Emotion-based `createStyles` and `sx` APIs, so agents trained on older code may still write them. Type-checking catches those.

### MUI (Material UI) 9

- **Version.** Material UI skipped v8 to align with MUI X v9. 9.0.0 was published to npm on 2026-04-07 and announced on 2026-04-08 ([Material UI v9.0](https://mui.com/blog/introducing-material-ui-v9/), [Introducing MUI v9](https://mui.com/blog/introducing-mui-v9/)). 9.5.0 came out on 2026-10-09. There were 33 stable releases in 2025 and 15 in 2026.
- **What v9 changed.** Accessibility and keyboard fixes to Tabs, Menu and Stepper. Removal of system props (`mt`, `color` and similar on `Box`/`Stack`/`Typography`, now in `sx`), of `GridLegacy`, of `Dialog`'s `PaperProps` and other deprecated props. New minimum browsers: Chrome 117, Safari 17 ([upgrade to v9](https://mui.com/material-ui/migration/upgrade-to-v9/)).
- **Styling.** Emotion remains a dependency. The v9 post lists "Remove dependency on Emotion" under next priorities, and says Base UI adoption "is expanding across Material UI" ([Material UI v9.0](https://mui.com/blog/introducing-material-ui-v9/)). Pigment CSS, MUI's zero-runtime experiment, is still `0.0.31` on npm (last published May 2026) and resolves to 132 packages with Material UI. It is not a practical alternative.
- **Number inputs.** "Material UI does not include a number field component out of the box." The docs give copy-in components "composed with the Base UI `NumberField`", with `format` accepting `Intl.NumberFormatOptions` ([Number Field](https://mui.com/material-ui/react-number-field/)).
- **Tables.** `Table` is a plain styled table. In MUI X Data Grid's MIT tier, "pagination is enabled by default and cannot be disabled" and it "is limited to pages of up to 100 rows" ([pagination](https://mui.com/x/react-data-grid/pagination/)). Column pinning and resizing are Pro, and row grouping and Excel export are Premium ([licensing](https://mui.com/x/introduction/licensing/)). Pro costs $299, Premium $599 and Enterprise $1,399 per developer per year ([pricing](https://mui.com/pricing/)). On 2026-04-08 Pro and Premium moved to per-application licensing ([2026 price changes](https://v8.mui.com/blog/2026-MUI-X-price-changes/)).
- **Dependencies.** Installing `@mui/material` with Emotion pulls in 79 packages. 44 of them come only through `@emotion/babel-plugin`, which `@emotion/react` lists as a runtime dependency for its Babel macro: Babel's parser and traverser, `cosmiconfig`, `resolve` and their dependencies. None appear in the browser bundle (checked by searching the built output). Adding Data Grid makes 86, and adding Data Grid, Charts, Date Pickers and `dayjs` makes 117.
- **React.** React 17 and later ([supported platforms](https://mui.com/material-ui/getting-started/supported-platforms/)), with a peer range that includes React 19.
- **Maintenance.** 99,335 stars and 1,522 open issues and PRs, run by a funded company.
- **Pairings.** `@mui/x-charts` (MIT tier) and `@mui/x-date-pickers` (MIT tier, which includes year views) both declare `@mui/material` and `@mui/system` as required peer dependencies. React Hook Form's `Controller` is the usual form pairing.
- **Agents.** MUI publishes `llms.txt` and `@mui/mcp` (0.1.9). There is a great deal of MUI code in training data, but much of it uses APIs removed in v7 and v9 (`InputProps`, `<Grid item xs>`, system props). Expect agents to write them and the type checker to catch them.

### shadcn/ui (on Base UI, Radix or React Aria)

- **Model.** A CLI (`shadcn`, 4.23.0) copies component source into the project, and the project owns it from then on. The CLI itself is a development tool with a large dependency tree (Babel, ts-morph, an MCP server), and none of it ships to the page.
- **Primitives.** "New projects now use Base UI by default. Radix is still fully supported," and "Radix is not being deprecated" (July 2026) ([Base UI as the default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)). React Aria became "a first-class component base" the same month, selected with `--base aria` ([React Aria](https://ui.shadcn.com/docs/changelog/2026-07-react-aria)). In September 2026, `cn` became a published package (no dependencies, published by the shadcn account) replacing `clsx` plus `tailwind-merge` ([cn](https://ui.shadcn.com/docs/changelog/2026-09-cn)).
- **Components.** The catalogue lists 68 components, including Field, Input Group, Select, Slider, Switch, Tabs, Dialog, Table, Data Table and Chart. There is no number field ([components](https://ui.shadcn.com/docs/components)).
- **Review volume.** The registry source for button, input, label, field, select, slider, switch, tabs, dialog and table is 951 lines on the Base UI base, 978 on Radix and 1,165 on React Aria (line counts of `apps/v4/registry/bases/*/ui/*.tsx` in `shadcn-ui/ui`, 2026-11-12).
- **Base UI.** Base UI comes from the MUI team. 1.0.0 shipped 2025-12-11, followed by monthly minors to 1.9.0 on 2026-10-09 ([releases](https://base-ui.com/react/overview/releases)). `NumberField` takes `format` (`Intl.NumberFormatOptions`), `locale`, `min`, `max`, `step`, `smallStep` and `largeStep`, plus a scrub area ([NumberField](https://base-ui.com/react/components/number-field)). It installs 9 packages (`@floating-ui/*`, `reselect`, `use-sync-external-store`, `@babel/runtime`).
- **Radix.** The unified `radix-ui` package installs 74 packages, all in the `@radix-ui` scope. The ten individual primitives this app needs, plus shadcn's helpers, install 53. There were 11 releases in 2026, and the primitives repo was last pushed on 2026-10-14.
- **Tailwind.** v4.0 shipped 2025-01-21 and 4.3.5 is current. Adding `tailwindcss` and `@tailwindcss/vite` to a Vite project adds 26 build-time packages. Many are optional per-platform native binaries, of which only one set installs on a given machine.
- **Pairings.** The Chart component wraps Recharts, and Data Table wraps TanStack Table (`@tanstack/react-table` 9.3.1, 5 packages).
- **Agents.** shadcn publishes `llms.txt` and an MCP server, and components live in the repo where agents can read them. One hazard: Radix composes with `asChild` and Base UI with `render`, and older agent output assumes Radix.

### React Aria Components and React Spectrum S2

- **React Aria Components.** "All components are extensively tested using many popular screen readers and devices", and they follow the W3C APG. Localised number and date formatting and parsing are included ([React Aria](https://react-aria.adobe.com/)). `NumberField` uses `formatOptions` ("compatible with the Intl.NumberFormat API"), which also restricts what can be typed ([NumberField](https://react-aria.adobe.com/NumberField)). In 1.17 (2026-04-14) the individual hook packages were consolidated into the `react-aria` and `react-stately` monopackages, giving "90% fewer dependencies" ([v1.17.0](https://react-aria.adobe.com/releases/v1-17-0.md)). It now installs 13 packages. It is unstyled: styling uses data attributes such as `[data-pressed]` or the Tailwind plugin.
- **React Spectrum S2.** 1.0 shipped 2025-12-16 ([releases](https://react-spectrum.adobe.com/releases/index.html)). It needs `unplugin-parcel-macros` as the first Vite plugin ([getting started](https://react-spectrum.adobe.com/getting-started)). Its `Fonts` module and `font-faces.css` load Adobe Clean from `https://use.typekit.net/…`, and for Chinese, Japanese and Korean locales they inject a Typekit script (read from the 1.8.2 package source). That is a third-party request from a page holding household finances, so S2 is a poor fit here.
- **Agents.** Both publish `llms.txt`, and `@react-spectrum/mcp` and Agent Skills exist (v1.15 and S2 1.1 release notes).

### Chakra UI 3

- 3.0 shipped 2024-10-22 and 3.38.0 on 2026-11-03. There were 51 stable releases in 2025 and 9 in 2026. The project blog shows steady feature posts through November 2026 ([blog](https://chakra-ui.com/blog)).
- Chakra "uses Emotion at runtime". Installation adds CLI-generated snippet files, and the provider composes `next-themes` for colour mode ([installation](https://chakra-ui.com/docs/get-started/installation)).
- `NumberInput` maps `formatOptions` to `Intl.NumberFormatOptions`, keeps the value as a string, and exposes `valueAsNumber` ([NumberInput](https://chakra-ui.com/docs/components/number-input)).
- It installs 151 packages: 77 `@zag-js/*` packages (through Ark UI), Emotion, and Emotion's Babel plugin tree. `@chakra-ui/charts` wraps Recharts.
- v3 replaced v2's API wholesale, and v2 code dominates older training data.

### Ant Design 6

- 6.0.0 shipped 2025-11-21 and 6.7.0 on 2026-11-04. There were 33 stable releases in 2026. "antd@6 requires React >= 18", and the React 19 compatibility patch is no longer needed ([v6 migration](https://ant.design/docs/react/migration-v6)).
- CSS variables are on by default. `zeroRuntime: true` (since 6.0.0) stops runtime style generation, and you then import `antd/dist/antd.css` or extract static CSS ([customise theme](https://ant.design/docs/react/customize-theme)). Dark mode is `theme.darkAlgorithm`.
- `Table` is the richest free table here (sorting, filtering, fixed header and columns, summary rows, virtual scrolling), and `InputNumber` formats through `formatter`/`parser` callbacks. There is also a built-in `Form`.
- It installs 65 packages (`@rc-component/*` and `@ant-design/*`), and it had the largest measured bundle. `@ant-design/charts` (G2-based) is the chart companion.

### Fluent UI React 9

- 9.75.2 was published 2026-11-10, with 25 stable releases in 2026. Its peer range is `react >=16.14.0 <20.0.0`.
- Griffel is "CSS-in-JS with near-zero runtime" that has "both runtime & build time implementations"; CSS extraction is "Experimental" ([Griffel README](https://github.com/microsoft/griffel)).
- `SpinButton` has `min`, `max`, `step` and `precision`, plus a `displayValue` string that the app must format and parse itself (`SpinButton.types.ts` in `microsoft/fluentui`). The package exports `Table` and `DataGrid` but no `Stack`, `Grid` or `Flex` layout component (checked in `@fluentui/react-components`' type definitions). It installs 88 packages. `@fluentui/react-charts` (d3-based) is the chart companion.

### Others considered

- **HeroUI 3** (3.0.0 on 2026-03-21, Apache-2.0) is a styled layer on React Aria plus Tailwind v4, with `NumberField` and `Table`. Its `@react-types/color` dependency drags in `@adobe/react-spectrum` through an auto-installed peer chain (50 packages, versus 34 without it). It is young, and it puts two dependency trees under one design.
- **Ark UI** 5.40.0 (the Chakra team's headless layer, 89 packages) and **Radix Themes** 3.3.0 (last release 2026-01-31) were not pursued.
- **PrimeReact 11** is excluded: its `LICENSE.md` says "A valid license key is required to use this software", and the free Community licence "requires annual renewal by confirming continued eligibility" (read from the 11.2.3 npm tarball).

## Method

- **Package counts.** For each library, `npm install --package-lock-only --ignore-scripts` (npm 11.12.1, Node 24.15.0) was run in an empty project with `react@19` and `react-dom@19`. Then I counted the unique package names in `package-lock.json`, excluding `react`, `react-dom` and `scheduler`. This resolves the real tree, including auto-installed peer dependencies, without downloading tarballs or running scripts. "Without Emotion's Babel plugin" counts packages reachable from the root when edges into `@emotion/babel-plugin` are cut.
- **Bundle sizes.** One sample screen was written per library with the same controls: two tabs, a text input, currency and percentage inputs, a year select, a slider, a switch, a button opening a dialog, a three-column two-row table, and the library's theme provider in dark mode where one exists. Each was built with Vite 8.3.8 and `@vitejs/plugin-react` in production mode. The emitted JS and CSS were measured with `gzip -9`, and the 67 KB React-only baseline was subtracted. I confirmed that unused components were tree-shaken by searching the output for names such as `Stepper` and `ColorPicker`.
  - Variants: MUI was built twice, with `TextField type="number"` and again adding Base UI's `NumberField` as MUI's docs suggest. Mantine was built twice, with the full `styles.css` and with the 26 per-component CSS files the sample needs (globals, the shared files Mantine's docs list, and the components used).
  - Caveats: one screen is not the app, and more components mean more cost. The shadcn sample approximates the copied components with the same Base UI primitives and Tailwind classes. S2 and HeroUI were not built.
- **Maintenance.** Release counts are from npm `time` metadata for stable versions only. Stars, open issues and commit authorship are from the GitHub API on 2026-11-12.
- **Not verified.**
  - How reliably agents write each library: the notes above are inferences from API churn and the libraries' own AI tooling, not measurements.
  - MUI's pricing-page feature matrix: the per-plan check marks did not render, so the plan split comes from the licensing page.
  - Accessibility: I compared vendor claims and test practices, not audit results.

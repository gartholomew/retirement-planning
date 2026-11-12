# Forms, validation and dates in a React 19 planner

Research primer for the "Tech stack" ticket (#13) on map #1. It compares libraries with stock React, JavaScript and HTML for three jobs: the household profile form, validating data (in the form and when a profile is loaded), and dates.

- **Question:** as of November 2026, should this app use a library for forms, for validation and schemas, and for dates, or build on React 19, the JavaScript built-ins and HTML?
- **Constraints from the map and #13:** static site, all computation in the browser, no backend, $0 a month. TypeScript (strict), React 19, Vite, Vitest. Targets are Baseline Widely available browsers. Runtime dependencies are limited to what the spec names, browser built-ins first. A human reviews every line that agents write. v1 uses a component library; MUI is the working assumption, and a sibling primer compares it with Mantine and shadcn/ui.
- **The form in question:** a large household profile (two people; accounts, balances, incomes, debts, one-time costs, repeated rows) plus lever controls. It never submits to a server. The projection recomputes live as values change. Numeric, currency and percentage inputs matter most.
- **Dates checked:** every source was read on **2026-11-12**. npm registry figures (versions, publish dates, dependencies, weekly downloads for 2026-11-05 to 2026-11-11) were queried the same day. Release cadence and versions go stale quickly; re-run the commands in [Method](#method) before relying on them.
- **Examples:** every figure and household detail here is fictional.

## Findings

1. **React 19's form features are built for submitting, and this form never submits.** A function passed to `<form action>` runs "when the form is submitted", receives a `FormData`, runs in a Transition, and resets the form's uncontrolled fields when it succeeds ([react.dev, `<form>`](https://react.dev/reference/react-dom/components/form)). `useActionState` queues calls and runs them one at a time, and its docs say to call it "in response to user events (like form submissions or button clicks)" ([react.dev, `useActionState`](https://react.dev/reference/react/useActionState)). Live recomputation is better served by plain controlled state plus `useDeferredValue`, which React documents for exactly this case: an input that must stay fast next to a chart that is slow to re-render ([react.dev, `useDeferredValue`](https://react.dev/reference/react/useDeferredValue)).
2. **A form library mainly saves work this app does not have.** Form libraries track submit state, dirty and touched flags, and keep inputs uncontrolled for speed. Here the whole profile must live in React state anyway, because the projection reads every value on every change. With MUI, React Hook Form also needs its `Controller` wrapper for most fields ([React Hook Form, Get started](https://react-hook-form.com/get-started)).
3. **Of the form libraries, React Hook Form and TanStack Form are healthy; Formik is dormant.** React Hook Form shipped 28 stable releases in 2026 to date, has zero runtime dependencies and has v8 in beta with breaking changes. TanStack Form reached 1.0 in March 2025, pulls in 6 packages, and has v2 in alpha. Formik's last commit and release were on 2025-11-10, with 841 open issues. Conform targets server actions and progressive enhancement, which a static app does not use.
4. **The hard part is the number input, and no form library solves it.** MUI recommends against `type="number"` because it accepts `e`, `+`, `-` and `.` and changes value on scroll ([MUI, Text Field](https://mui.com/material-ui/react-text-field/)). The GOV.UK Design System says the same and recommends `inputmode="numeric"` or `"decimal"` on a text input ([GOV.UK, Text input](https://design-system.service.gov.uk/components/text-input/)). MUI ships no number field: its docs offer a recipe built on Base UI's `NumberField` ([MUI, Number Field](https://mui.com/material-ui/react-number-field/)). A small house `NumberField`, plus `Intl.NumberFormat` for display, is needed whichever way the form goes.
5. **For validation, a schema library is worth its weight, mainly at the load boundary.** A household profile loaded from a file, cloud folder, link or QR code is untrusted input. A schema gives the TypeScript type and the runtime check from one declaration; hand-written type guards for a nested profile run to hundreds of lines and drift from the types. Zod 4, Valibot 1 and ArkType 2 all have current releases and all implement **Standard Schema**, a shared type-only interface that React Hook Form, TanStack Form, Conform and Mantine Form accept.
6. **Zod is the safest bet for agents; Valibot is the smallest.** Zod has 451 million weekly downloads against Valibot's 32 million and ArkType's 3 million. Both Zod and Valibot have zero dependencies. A sample profile schema bundles to 26.6 kB gzipped in Zod's main API, 6.6 kB in `zod/mini` and 1.9 kB in Valibot (measured here). Zod 4 changed many Zod 3 idioms; the old forms still work but are marked `@deprecated` ([Zod 4 changelog](https://zod.dev/v4/changelog)).
7. **Zod and ArkType generate code with `new Function` by default.** Under a strict Content Security Policy (CSP) without `'unsafe-eval'`, Zod falls back to slower parsing but the probe still reports a CSP violation; `z.config({ jitless: true })` turns it off (Zod source, `v4/core/util.js`; [Zod, compile](https://zod.dev/compile)). Valibot never generates code. ArkType keeps undeclared keys by default, while Zod and Valibot strip them (tested here).
8. **Temporal is a finished standard but is not Baseline yet.** TC39 moved Temporal to Stage 4 on 2026-03-11, for ECMAScript 2027 ([TC39 notes, 2026-03-11](https://github.com/tc39/notes/blob/HEAD/meetings/2026-03/march-11.md#temporal-for-stage-4)). It shipped in Firefox 139 (May 2025) and Chrome and Edge 144 (January 2026). Safari added it in the 27.3 beta of 2026-11-03 ([Safari 27.3 beta notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)). web-features marks it `baseline: false`. Once Safari 27.3 ships it becomes Baseline Newly available, and Widely available 30 months later: around mid-2029, not before.
9. **This app needs no date library and no date picker.** Its dates are whole years, birth years and months, ages, and "the year a person turns N". These are small integers: `birthYear + 65` needs no library. The one trap is `Date` itself: a date-only string such as `"2026-01-01"` parses as midnight UTC, which in Canada is the previous evening ([MDN, `Date.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)). Storing `{ year, month }` as integers avoids it entirely.
10. **MUI X Date Pickers would cost a date library and about 54 kB gzipped for no gain.** The pickers require an adapter for Day.js, date-fns, Luxon or Moment (plus Jalali, Hijri and Buddhist variants); there is no Temporal or native `Date` adapter, and the request for one has been open since 2021 ([mui/mui-x#4399](https://github.com/mui/mui-x/issues/4399)). A year is a number field and a month is a 12-item select. The native `<input type="month">` is not Baseline: desktop Firefox and Safari lack it (web-features).

## Comparison tables

Figures: npm registry, 2026-11-12. "Stable releases" counts non-prerelease versions published in each calendar year (2026 runs to 12 November). "Packages installed" is everything npm adds besides the package itself, excluding peer dependencies such as React. Gzipped sizes were measured by bundling a typical import with esbuild 0.28.2, minified, with React external (see [Method](#method)).

### Forms

| | Stock React 19 + HTML | React Hook Form | TanStack Form | Formik | Conform |
|---|---|---|---|---|---|
| Latest (date) | React 19.3.1 (2026-10-14) | 7.92.0 (2026-11-11); 8.0.0-beta.5 | 1.33.5 (2026-08-11); 2.0.0-alpha.3 | 2.4.9 (2025-11-10) | 1.21.3 (2026-10-31) |
| Stable releases 2025 / 2026 | n/a | 22 / 28 | 103 / 21 | 2 / 0 | 27 / 16 |
| Health | React core | Very active; v8 beta changes `id` to `key` in field arrays, `any` to `unknown`, drops `watch(callback)` | Active; v2 alpha renames APIs | Dormant: last commit 2025-11-10, 841 open issues | Active; one author made 625 of the commits, the next human 23 |
| React 19 | Native | Peer `^19`; several React Compiler bugs fixed in 2025–2026, v8 targets compiler support | Peer `^19` | Peer `>=16.8`; a React 19 ref fix in the last release | Peer `>=18` |
| Packages installed | 0 | 0 (+2 with `@hookform/resolvers`) | 6 | 9 (lodash, lodash-es and others) | 1 (+1 per schema adapter) |
| Gzipped (measured) | 0 | 15.9 kB | 17.6 kB | 13.9 kB | 9.2 kB |
| Weekly downloads | n/a | 62.3 M | 6.9 M | 5.9 M | 0.42 M |
| Model | Controlled state you own | Uncontrolled-first; `Controller` for controlled components | Controlled, typed field paths, headless | Controlled | Reads the DOM form as `FormData`, server-first |
| With MUI `TextField` | Pass `value`, `onChange`, `error`, `helperText` | Wrap each field in `Controller` | Field render prop passes the value, `handleChange` and `handleBlur` to `TextField` | `Field` with `component` or `useField` | `useControl` hook for custom controls; an MUI example in its repo, no MUI guide |
| Fits a live, never-submitted form | Yes | Partly: live values need `useWatch` across the form | Yes, via store subscriptions | Partly; dormant | Poorly: its strengths are server actions and no-JS forms |
| Agent reliability (judgement) | High; plain React | High; most common, but v7 vs v8 idioms will mix | Medium; fewer examples, API changed across 0.x, 1.x, 2.x | High but dated patterns | Low |
| Reviewability (judgement) | Plain code, more of it | Compact; behaviour hidden in registration and modes | Verbose render props, explicit types | Familiar, verbose | Concise but unfamiliar |

Others worth naming: **Final Form** (`react-final-form` 7.0.1, May 2026, about one release a year); **Mantine Form** (`@mantine/form` 9.8.0, 3 packages, Standard Schema through `schemaResolver` ([Mantine, schema validation](https://mantine.dev/form/schema-validation/)); it does not depend on `@mantine/core`, so it works without Mantine's components); **Formisch** (`@formisch/react` 1.2.0, from Valibot's author, needs Valibot; 12,700 weekly downloads). shadcn/ui documents React Hook Form, TanStack Form and Formisch, with React `useActionState` "coming soon" ([shadcn/ui, Forms](https://ui.shadcn.com/docs/forms)).

### Validation and schemas

| | Hand-written type guards | Zod 4 | Valibot 1 | ArkType 2 |
|---|---|---|---|---|
| Latest (date) | n/a | 4.6.7 (2026-10-12) | 1.5.0 (2026-09-09) | 2.2.9 (2026-10-20) |
| Major released | n/a | 4.0.0, 2025-07-09 | 1.0.0, 2025-03-19 | 2.0.0, 2025-01-17 |
| Stable releases 2025 / 2026 | n/a | 117 / 19 (plus canaries) | 3 / 6 | 35 / 9 |
| Packages installed | 0 | 0 | 0 | 3 (`@ark/schema`, `@ark/util`, `arkregex`) |
| Gzipped, sample profile schema | Depends on size | 26.6 kB; `zod/mini` 6.6 kB | 1.9 kB | 47.7 kB |
| Weekly downloads | n/a | 451 M | 32 M | 3.0 M |
| Type from schema | No: type and guard written twice | `z.infer` | `v.InferOutput` | `typeof T.infer` |
| Standard Schema | No | Yes | Yes | Yes |
| Unknown keys | Whatever you write | Stripped by default | Stripped by default | Kept by default |
| `NaN` / `Infinity` for `number` | Whatever you write | Both rejected | `NaN` rejected, `Infinity` accepted | `NaN` rejected, `Infinity` accepted |
| Code generation (`new Function`) | No | Yes by default; `jitless` turns it off | No | Yes by default; `jitless` option |
| Agent reliability (judgement) | High for small guards, error-prone for large nested ones | Highest; risk of Zod 3 idioms: deprecated ones are marked `@deprecated`, removed ones fail type-checking | Good; pipe API less common | Lower; string-based type syntax |
| Reviewability (judgement) | Long but ordinary code | Declarative method chains | Declarative `pipe` calls | Compact strings, its own mini-language |

**Standard Schema** is not a library to choose between: it is a TypeScript interface (`@standard-schema/spec` 1.1.0, 2025-12-15, type-only) that lets a form library accept any compliant schema "with no library-specific adapters" ([standardschema.dev](https://standardschema.dev/)). It keeps the schema choice reversible.

### Dates

| | Integers + `Intl` + `Date` | `Temporal` | date-fns | Day.js | Luxon |
|---|---|---|---|---|---|
| Latest (date) | Built in | Built in where shipped; `temporal-polyfill` 1.0.8 (2026-11-04) | 4.4.0 (2026-05-29) | 1.11.23 (2026-08-17); 2.0 alpha | 3.7.2 (2025-09-05) |
| Stable releases 2025 / 2026 | n/a | polyfill 1 / 10 | 0 / 4 (gap from 2024-09 to 2026-05) | 6 / 4 | 5 / 0 (commits to 2026-08) |
| Baseline | `Date` and `Intl` Widely available | Not Baseline; Safari 27.3 in beta | n/a | n/a | n/a |
| Packages installed | 0 | polyfill: 2 | 0 | 0 | 0 |
| Gzipped (measured) | 0 | polyfill 19.3 kB (`@js-temporal/polyfill` 46.8 kB) | 5.9 kB for four functions | 3.4 kB core | 21.9 kB |
| Weekly downloads | n/a | polyfill 7.6 M | 117 M | 108 M | 58 M |
| MUI X adapter | No | No (third-party only) | Yes | Yes | Yes |
| Need for whole years and months | Enough | More than needed | More than needed | More than needed | More than needed |

## Recommendation for this project

### Forms: stock React, no form library

Keep the profile in React state and write controlled MUI fields against it:

- **State:** one `useReducer` (or `useState`) holding the whole profile, with small named update actions for people, accounts and repeated rows. The projection reads the same object, through `useDeferredValue` so typing stays responsive.
- **Inputs:** a house `NumberField` (with `MoneyField` and `PercentField` variants) wrapping MUI's `TextField` with `inputMode="decimal"`. It keeps the text the user is typing in local state, parses it to a number or `null`, and formats with `Intl.NumberFormat` (`style: 'currency', currency: 'CAD'`, or `style: 'percent'`) when the field loses focus. If its parsing grows hairy, Base UI's `NumberField` is the documented MUI route.
- **Errors:** derived from the schema on each change (see below) and shown after a field is first left, through `TextField`'s `error` and `helperText`.
- **React 19 actions:** not used. Nothing is submitted. Import and export are buttons and file inputs, not form submissions.

Why: the profile must be in state anyway for live recomputation, so a library would mostly add a second model of the same data. Stock code adds no dependency, and agents write plain controlled React reliably. Its cost is more lines, but each line is ordinary code a reviewer can read without knowing a library's registration rules.

Fallback: if repeated rows or cross-field rules become unwieldy, **React Hook Form** is the escape hatch (zero dependencies, the most examples, Standard Schema through `@hookform/resolvers`). Adopt it at v8, once stable, to avoid a v7-to-v8 migration. TanStack Form fits the controlled model better but has more dependencies and is mid-way to v2.

### Validation: Zod 4 at both boundaries

- **One schema module** in the projection engine (pure TypeScript, no React) defines the current profile and exports `type Profile = z.infer<typeof ProfileSchema>`.
- **Form:** run `ProfileSchema.safeParse(profile)` on each change and map `issues` by `path` to fields. No form library is needed to do this.
- **Load boundary:** parse JSON, check the envelope, run the migration chain, then validate with the current schema before the result replaces anything (sketch below).
- **Settings:** call `z.config({ jitless: true })` at start-up if the site sets a CSP without `'unsafe-eval'`; use `z.strictObject` where an unexpected key should be an error rather than dropped; pin the exact version, since Zod 4.4 shipped "potentially breaking bug fixes" in a minor release ([Zod v4.4.0 release](https://github.com/colinhacks/zod/releases/tag/v4.4.0)).
- **Agents:** turn on `@typescript-eslint/no-deprecated` so Zod 3 idioms fail review automatically.

Why Zod over Valibot: zero dependencies either way, and agent reliability and readability favour Zod's method chains. The 25 kB difference is small next to MUI (MUI's `TextField` alone measured 58 kB gzipped with its styling engine). Choose **Valibot** instead if bundle size or an eval-free library matters more. Both implement Standard Schema, so the choice stays reversible.

Hand-written guards are reasonable only for the tiny envelope check (`schemaVersion` is an integer), not for the profile.

### Dates: integers, `Intl` and one call to `Date`; no library, no Temporal, no picker

- Store birth year and month, and every event year, as integers. Ages and "the year a person turns N" are integer arithmetic in the engine.
- Use `new Date().getFullYear()` (and `getMonth() + 1`) only to find "now", in one injectable function so tests can fix the date.
- Show month names with `Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })` on a `Date.UTC(...)` value, or a fixed 12-item list.
- Inputs: a year is a `NumberField` with `min` and `max`; a month is a `Select`. No MUI X Date Pickers, so no Day.js or date-fns.
- Temporal: do not polyfill for v1. Revisit when it becomes Baseline Widely available (about mid-2029); the integer model migrates to `Temporal.PlainYearMonth` trivially if ever needed.

### If the component library is not MUI

- **Mantine:** it ships `NumberInput`, which "is based on react-number-format" and takes `thousandSeparator`, `prefix`, `suffix` and `decimalScale` ([Mantine, NumberInput](https://mantine.dev/core/number-input/)). That removes most of the house `NumberField`. `@mantine/form` is first-party, accepts Standard Schema, and is reasonable to use with Mantine. `@mantine/dates` requires Day.js ("you cannot change it to another date library") and offers `YearPickerInput` and `MonthPickerInput`; they are not needed either ([Mantine Dates](https://mantine.dev/dates/getting-started/)).
- **shadcn/ui:** components are copied into the repo. Its forms docs cover React Hook Form, TanStack Form and Formisch around a `Field` component whose examples also work with plain inputs; `FieldError` accepts issues from any Standard Schema validator ([shadcn/ui, Field](https://ui.shadcn.com/docs/components/base/field)). Its component list has no number input ([shadcn/ui, Components](https://ui.shadcn.com/docs/components)), so the house `NumberField` stays. Its Calendar uses `react-day-picker`, which depends on date-fns and `@date-fns/tz`; again, not needed for years and months.
- The validation and date recommendations do not change.

## Forms in detail

### Terms

- **Controlled input:** React state holds the value; the input shows `value` and reports `onChange`. **Uncontrolled input:** the DOM holds the value; React reads it when needed (via a ref or `FormData`).
- **Constraint validation:** the browser's built-in checks from attributes such as `required`, `min`, `max`, `step` and `pattern`, read through `validity` and set with `setCustomValidity()`. Baseline Widely available since 2021 (web-features `constraint-validation`).
- **`:user-invalid`:** a CSS pseudo-class that matches an invalid field only after the user has interacted with it. Baseline Widely available since 2026-05-02 (web-features `user-pseudos`).

### React 19 built-ins

React 19 added Actions to forms ([react.dev, `<form>`](https://react.dev/reference/react-dom/components/form)):

- `<form action={fn}>` calls `fn(formData)` on submit, inside a Transition. Pending state is available to children through `useFormStatus`.
- After a successful action, React resets the form's **uncontrolled** fields; `requestFormReset` triggers the same reset manually.
- `useActionState` is "`useReducer` for side effects from user Actions". It queues dispatches and runs them in order ([react.dev, `useActionState`](https://react.dev/reference/react/useActionState)).

These solve submission: pending spinners, server round trips, resetting after success. This app has none of that. What it needs is a value that updates the projection on every keystroke without making typing lag. React's documented tool for that is `useDeferredValue`: the input renders with the latest value while a `memo`-wrapped slow component renders with a deferred copy that "lags behind" and catches up ([react.dev, `useDeferredValue`](https://react.dev/reference/react/useDeferredValue)).

### Native HTML

- **`type="number"`** is Baseline Widely available but a poor fit. MUI says it "allows certain non-numeric characters ('e', '+', '-', '.') and silently discards others" and that scrolling "can cause accidental and hard-to-notice changes" ([MUI, Text Field](https://mui.com/material-ui/react-text-field/)). GOV.UK: "Do not use `<input type="number">` unless your user research shows that there's a need for it" ([GOV.UK, Text input](https://design-system.service.gov.uk/components/text-input/)).
- **`inputmode="decimal"`** on a text input shows a numeric keypad with a decimal separator on phones. Baseline Widely available since 2024-06 (web-features `inputmode`). GOV.UK notes some on-screen keypads cannot type a minus sign; use plain text where negatives are allowed.
- **Constraint validation** works, but the browser shows its messages only on submit or `reportValidity()`, in its own style. With MUI, errors go through `error` and `helperText`. Passing `min`, `max` and `required` through `slotProps.htmlInput` still helps assistive technology.

### The number field every option needs

None of the form libraries parse "12,500", "$12,500" or "4.5%" for you; they pass strings or numbers through. The work sits in one component:

```tsx
// Sketch only: a fictional MoneyField. Keeps the typed text separate from the parsed number.
function MoneyField({ label, value, onChange }: {
  label: string; value: number | null; onChange: (v: number | null) => void;
}) {
  const format = (v: number | null) => (v === null ? '' : cad.format(v));
  const [text, setText] = useState(format(value));
  const [focused, setFocused] = useState(false);
  const invalid = text !== '' && parseAmount(text) === null; // parseAmount strips "$", spaces and separators; null if invalid
  return (
    <TextField
      label={label}
      value={focused || invalid ? text : format(value)}
      error={!focused && invalid}
      helperText={!focused && invalid ? 'Enter an amount, such as 12,500' : undefined}
      slotProps={{ htmlInput: { inputMode: 'decimal' } }}
      onFocus={() => { setFocused(true); setText(value === null ? '' : String(value)); }}
      onBlur={() => setFocused(false)}
      onChange={(e) => { setText(e.target.value); const v = parseAmount(e.target.value); if (v !== null || e.target.value === '') onChange(v); }}
    />
  );
}
const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
```

Ready-made options, if hand parsing grows:

- **Base UI `NumberField`** (`@base-ui/react` 1.9.0, 8 packages installed, 13.6 kB gzipped): takes `Intl.NumberFormatOptions` as `format`, reports `number | null`, and leaves mouse-wheel changes off unless `allowWheelScrub` is set ([Base UI, Number Field](https://base-ui.com/react/components/number-field)). MUI's own number-field page uses it ([MUI, Number Field](https://mui.com/material-ui/react-number-field/)).
- **`react-number-format`** 5.4.5 (0 packages installed, 5.9 kB gzipped): formats as you type; MUI's Text Field page shows it as an `inputComponent` ([MUI, Text Field](https://mui.com/material-ui/react-text-field/)). Last release 2026-03-22.

### React Hook Form

- **Status:** 7.92.0 on 2026-11-11; weekly to fortnightly releases through 2026; 8.0.0-beta.5 on 2026-10-23 ([releases](https://github.com/react-hook-form/react-hook-form/releases)). v8 breaking changes include `any` to `unknown` in public types, the field-array identifier renamed from `id` to `key`, `watch(callback)` removed in favour of `subscribe()`, and method reference changes "to support React Compiler" ([v8.0.0-beta.5 notes](https://github.com/react-hook-form/react-hook-form/releases/tag/v8.0.0-beta.5)).
- **React Compiler:** the issue tracker shows a run of compiler-related bugs in v7 during 2025–2026 (for example #12598 "watch() does not update with react-compiler", #12618, #13095, #13790), now fixed or targeted by v8. This matters only if the project enables React Compiler.
- **MUI:** the library "embraces uncontrolled components and native HTML inputs". For components that do not expose the input's `ref`, the docs use `Controller`; with MUI's `TextField`, `inputRef={field.ref}` lets it focus a field with an error ([Get started](https://react-hook-form.com/get-started)).
- **Schemas:** `resolver` with `@hookform/resolvers` (7.0.6, one dependency), which supports Zod 4, Valibot, ArkType and "any library that implements Standard Schema".
- **Fit here:** live recomputation needs the whole form's values on every change (`useWatch` or `subscribe`), which gives up much of the uncontrolled performance benefit.

### TanStack Form

- **Status:** 1.0.0 on 2025-03-02; 1.33.5 on 2026-08-11; 2.0.0-alpha.0 on 2026-08-10 and alpha.3 on 2026-10-23, with renamed APIs such as `schemaOutputs` becoming `validatorOutputs` ([releases](https://github.com/TanStack/form/releases)). 238 open issues.
- **Dependencies:** `@tanstack/form-core`, `@tanstack/react-store`, `@tanstack/store`, `@tanstack/pacer-lite`, `@tanstack/devtools-event-client` and `use-sync-external-store`: 6 packages, all but one from TanStack.
- **Schemas:** "natively supports all libraries following the Standard Schema specification", naming Zod, Valibot, ArkType and Effect Schema; validators run on change, blur or submit, with async debounce ([Validation guide](https://tanstack.com/form/latest/docs/framework/react/guides/validation)).
- **UI libraries:** "a headless library"; its docs show Material UI, Mantine, shadcn/ui and Chakra examples; the MUI `TextField` one passes `defaultValue={state.value}`, `onChange` and `onBlur` ([UI libraries guide](https://tanstack.com/form/latest/docs/framework/react/guides/ui-libraries)).

### Formik

Formik 2.4.9 on 2025-11-10 fixed a React 19 ref issue. Before 2025-11 the previous release was 2.4.6 in April 2024. The repository's last commit is that 2025-11-10 release, with 841 open issues ([jaredpalmer/formik](https://github.com/jaredpalmer/formik)). It is not archived, but nothing indicates active development. It installs 9 packages, including both `lodash` and `lodash-es`. Not recommended for new code.

### Conform

Conform "progressively enhance[s] HTML forms with React", with "native Server Actions support for Remix and Next.js" and Standard Schema support ([README](https://github.com/edmundhung/conform)). It reads values from the form as `FormData` strings and coerces them through its schema helpers. Its strengths (forms that work before JavaScript loads, server round trips) do not apply to a static, client-only app.

## Validation and schemas in detail

### Terms

- **Schema:** a runtime object describing the shape of data, which can check a value and from which the static TypeScript type is inferred.
- **Trust boundary:** the point where data from outside the app (a file, a cloud folder, a link or a QR code) enters. Everything crossing it is treated as hostile until validated.
- **Content Security Policy (CSP):** a policy, set by header or `<meta>` tag, restricting what a page may run. Without `'unsafe-eval'`, `eval` and `new Function` throw.

### The load boundary and migrations

The profile-storage primer recommends a `schemaVersion` in every stored copy and a chain of migration functions run on load. Any of the three libraries supports this; the pattern is independent of the library:

```ts
// Sketch only. Migrations take the previous version's frozen type and return the next one.
const Envelope = z.object({ schemaVersion: z.number().int().positive() });
const migrations: Record<number, (old: any) => unknown> = {
  1: (v1: ProfileV1) => ({ ...v1, schemaVersion: 2, people: v1.people.map(addRetirementMonth) }),
  2: (v2: ProfileV2) => ({ ...v2, schemaVersion: 3, oneTimeCosts: v2.lumpSums ?? [] }),
};

// `json` is plain text: any decryption or decompression of the shared envelope has already happened.
export function loadProfile(json: string): Result<Profile> {
  let data: unknown = JSON.parse(json); // throws on malformed text; the caller reports it
  const envelope = Envelope.safeParse(data);
  if (!envelope.success) return refuse('Not a household profile');
  const { schemaVersion } = envelope.data;
  if (schemaVersion > CURRENT_VERSION) return refuse('Saved by a newer version of the app');
  for (let v = schemaVersion; v < CURRENT_VERSION; v++) data = migrations[v](data);
  return ProfileSchema.safeParse(data); // validates the migrated result against today's schema
}
```

- Validate after migrating, so only today's schema needs to be complete. Freeze old versions as TypeScript types, and keep one fictional fixture file per historical version, so Vitest can run each fixture through the whole chain.
- Zod and Valibot return a new object holding only declared keys by default. Tested here with Zod 4.6.7 and Valibot 1.5.0, a JSON input carrying an extra key and a `"__proto__"` key came back with neither. ArkType 2.2.9 kept both unless configured to delete undeclared keys.
- `JSON.parse` cannot produce `NaN` or `Infinity`, but form text can: `Number("Infinity")` is `Infinity`. Zod's `z.number()` rejects both; Valibot and ArkType accept `Infinity` unless a finite check is added (tested here).

### Zod 4

- **Status:** 4.0.0 on 2025-07-09; 4.6.7 on 2026-10-12. Minor releases every one to four months, each followed by bursts of patches ([releases](https://github.com/colinhacks/zod/releases)). Recent additions: `z.compile()` for precompiled parsers (4.5), `.validate()` boolean checks and a standalone `@zod/mini` package (4.6). 4.4 was billed as "a wide set of correctness and soundness fixes", some of which "intentionally make Zod stricter".
- **Zod 3 idioms changed in 4** ([changelog](https://zod.dev/v4/changelog)): `message`, `invalid_type_error` and `required_error` gave way to one `error` parameter; `.format()` and `.flatten()` to `z.treeifyError()`; `z.string().email()` to `z.email()`; `.strict()` and `.passthrough()` to `z.strictObject()` and `z.looseObject()`; `.merge()` to `.extend()`. The classic API's schema type definitions carry 47 `@deprecated` markers (`v4/classic/schemas.d.ts`, 4.6.7), so editors and lint flag the old forms.
- **Two APIs:** the classic method-chain API (`z.number().int().min(0)`) and Zod Mini's functional API (`z.number().check(z.int(), z.minimum(0))`), which tree-shakes to a quarter of the size in our sample (6.6 kB against 26.6 kB).
- **Code generation:** object parsing uses a fast path compiled with `new Function` whenever a probe says it is allowed. The source notes that "strict CSPs report the caught `new Function` as a `securitypolicyviolation` even though the throw is swallowed", and skips the probe under `jitless` (`zod/v4/core/util.js`, 4.6.7). `z.compile()` is opt-in and tree-shaken away when unused ([Zod, compile](https://zod.dev/compile)).

### Valibot 1

- **Status:** 1.0.0 on 2025-03-19; 1.5.0 on 2026-09-09; a slower cadence of 3 stable releases in 2025 and 6 in 2026. 241 open issues ([open-circle/valibot](https://github.com/open-circle/valibot)).
- **Design:** every check is a separate function composed with `v.pipe(v.number(), v.integer(), v.minValue(0))`, so a bundle contains only what is used. Our sample schema was 1.9 kB gzipped.
- **No code generation:** nothing in the published package calls `new Function`, so it needs no CSP setting.
- Formisch, a form library by the same author, builds on it.

### ArkType 2

- **Status:** 2.0.0 on 2025-01-17; 2.2.0 on 2026-03-04; 2.2.9 on 2026-10-20 ([arktypeio/arktype](https://github.com/arktypeio/arktype)).
- **Design:** types written as strings that mirror TypeScript, such as `'1900 <= number.integer <= 2100'`. Fast and expressive, but a reviewer must learn its string syntax, and agents see far fewer examples.
- Three packages installed; 47.7 kB gzipped for our sample; JIT-compiles with `new Function` unless `jitless` is set; keeps undeclared keys by default.

### Hand-written type guards

A guard such as `function isProfile(x: unknown): x is Profile` is zero-dependency, plain code. For a profile with two people, several account kinds and repeated rows, it grows to hundreds of lines of `typeof` and `Array.isArray` checks, each duplicating a field of the `Profile` type. Nothing stops the two from drifting, and error reporting (which field, why) must be built by hand. That is the work a schema library does, so guards are best kept to tiny checks.

## Dates in detail

### Terms

- **TC39 stages:** the JavaScript standards committee's process. Stage 3 means the design is done and engines may ship it; **Stage 4** means it is finished and will be in the next yearly edition of ECMAScript.
- **Baseline:** the web-features project's status for a web feature. **Newly available** means it works in the current version of every major browser (Chrome, Edge, Firefox, Safari, on desktop and mobile). **Widely available** means 30 months have passed since then.
- **Polyfill:** a library that implements a missing built-in in JavaScript.
- **Date adapter:** the bridge MUI X Date Pickers uses to work with a date library's objects.

### What the app's dates are

Birth years and months, ages, retirement years, "the year a person turns 71", and years of one-time costs. None needs a time, a time zone or a day of the month. As integers:

```ts
// Sketch only, fictional values.
const turnsAge = (birthYear: number, age: number) => birthYear + age;        // turnsAge(1975, 65) === 2040
const ageInYear = (birthYear: number, year: number) => year - birthYear;      // age reached during that year
const ageAt = (b: { year: number; month: number }, year: number, month: number) =>
  year - b.year - (month < b.month ? 1 : 0);                                  // completed years at a given month
```

These are easier to review and test than any library call, and they round-trip through JSON unchanged.

### Native `Date` and `Intl`

- `Date` is needed only for "what year and month is it now". `new Date().getFullYear()` and `getMonth()` use local time, which is what a household in BC expects.
- The trap to avoid is parsing date strings. "Date-only" ISO strings imply UTC, so `Date.parse("2019-01-01")` is midnight UTC, while `Date.parse("2019-01-01T00:00:00")` is local midnight ([MDN, `Date.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)). In BC, the first is 4 p.m. or 5 p.m. on 31 December. Storing integers sidesteps it.
- `Intl.DateTimeFormat` formats month names in the user's language; `Intl.NumberFormat` formats currency (`style: 'currency', currency: 'CAD'`) and percentages (`style: 'percent'`, which multiplies by 100: MDN's example formats `0.55` as `+55%`) ([MDN, `Intl.NumberFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat)). `Intl` is Baseline Widely available (web-features `intl`).

### Temporal

- **Standard:** Stage 4 at the TC39 meeting of 2026-03-11 ("Temporal advances to stage 4"), with the conclusion recorded in the meeting notes ([TC39 notes](https://github.com/tc39/notes/blob/HEAD/meetings/2026-03/march-11.md#temporal-for-stage-4)). The finished-proposals list gives 2027 as the expected publication year ([tc39/proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md)).
- **Engines:** Firefox 139 (2025-05-27), Chrome 144 (2026-01-13), Node 26 (2026-05-05) ([proposal README](https://github.com/tc39/proposal-temporal)). MDN's compatibility data lists Safari 27.3, which BCD records as a beta ([BCD `Temporal.json`](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Temporal.json)); Apple's Safari 27.3 beta notes of 2026-11-03 say "Added support for `Temporal`". Press coverage expects OS 27.3 for everyone in early December 2026 (not a primary source).
- **Baseline:** web-features 3.46.0 marks `temporal` as `baseline: false`, supported in Chrome, Edge and Firefox only. When Safari 27.3 is released, Temporal becomes Newly available; Widely available follows 30 months later, around mid-2029 if Safari ships in December 2026.
- **Polyfills:** `temporal-polyfill` 1.0.8 (2 packages installed, 19.3 kB gzipped, 10 releases in 2026) and `@js-temporal/polyfill` 0.5.1 (1 package, 46.8 kB gzipped, no release since 2025-03-31). The project's dependency rule makes a 19 kB polyfill hard to justify for integer years.
- **Fit:** `Temporal.PlainYearMonth` is the exact type for a birth month. If Temporal becomes Widely available, an integer `{ year, month }` maps onto it directly, so nothing is lost by waiting.

### Date libraries

- **date-fns** 4.4.0 (2026-05-29): functions over native `Date`; zero dependencies; tree-shakes well (5.9 kB gzipped for four functions including `format`). No releases between 4.1.0 (2024-09-17) and 4.2.0 (2026-05-18); 1,115 open issues.
- **Day.js** 1.11.23 (2026-08-17): small immutable wrapper (3.4 kB core) with plugins; 2.0 has been in alpha; 1,454 open issues. Required by Mantine's date components.
- **Luxon** 3.7.2 (2025-09-05): rich time zone and duration support; 21.9 kB gzipped; commits through August 2026 but no 2026 release.
- **Moment** is in maintenance mode and not considered.

All three solve problems this app does not have: time zones, durations, parsing and formatting arbitrary dates.

### MUI X Date Pickers

- `@mui/x-date-pickers` 9.17.0 (2026-10-30), MIT-licensed; range pickers are in the commercial Pro package ([MUI X, Getting started](https://mui.com/x/react-date-pickers/getting-started/)).
- It needs a `LocalizationProvider` with an adapter. Version 9.17.0 ships `AdapterDayjs`, `AdapterDateFns`, `AdapterLuxon`, `AdapterMoment` and variants for Jalali, Hijri and Buddhist calendars, all as optional peer dependencies. There is no Temporal or native-`Date` adapter; [mui/mui-x#4399](https://github.com/mui/mui-x/issues/4399), open since 2021-10-14, tracks Temporal, and a commenter points to a third-party `mui-temporal-pickers` package.
- `DatePicker` supports `views={['month', 'year']}` ([MUI X, Date Picker](https://mui.com/x/react-date-pickers/date-picker/)).
- Cost measured here: `DatePicker`, `LocalizationProvider` and `AdapterDayjs` with Day.js came to 54.5 kB gzipped on top of MUI's core and Emotion, and 19 more packages installed besides the date library.
- For a birth year and month, a year `NumberField` and a 12-item `Select` give the same result with no new dependency. The native `<input type="month">` is not an option: web-features shows no support in desktop Firefox or desktop Safari.

## Not verified, and open questions

- **Agent reliability** is a judgement, not a measurement. No benchmark of coding agents on these libraries was found.
- **Safari 27.3's release date** is from press coverage ("early December" 2026), not Apple. Temporal's Widely available date depends on it.
- **MUI X year-only view:** the docs show `views={['month', 'year']}` but no year-only example. Moot if no picker is used.
- **Whether the project enables React Compiler** is not decided; it affects React Hook Form v7 more than the other options.
- **Whether the site sets a CSP** is not decided; if it forbids `'unsafe-eval'`, Zod needs `jitless`, and Valibot needs nothing.
- **The house `NumberField`'s parsing rules** (which thousands separators, negative amounts, French-Canadian input such as `12 500,50`) need a decision when the UI is designed; Base UI's `NumberField` has a `locale` prop (default: the user's runtime locale) and parses typed text, though its docs do not spell out which formats it accepts.

## Method

All commands were run on 2026-11-12, with Node 24.15.0 and npm 11.12.1.

- **Versions and cadence:** `npm view <pkg> time --json`, counting non-prerelease versions by year; `npm view <pkg> version dependencies peerDependencies`.
- **Packages installed:** in an empty directory, `npm install <pkg> --package-lock-only --ignore-scripts --legacy-peer-deps`, then counting entries in `package-lock.json` other than the package itself. `--legacy-peer-deps` leaves out peers such as React and MUI.
- **Downloads:** `https://api.npmjs.org/downloads/point/last-week/<pkg>` (2026-11-05 to 2026-11-11).
- **Sizes:** each library installed at its latest version; an entry file importing a typical surface (for forms, the main hooks and components; for schemas, the same small fictional profile schema in each library; for dates, a few functions or the main class); bundled with `esbuild --bundle --minify --format=esm` (0.28.2) with `react` and `react-dom` external, then `gzip -9`. Real app bundles share code between libraries, so treat these as relative, not absolute.
- **Baseline:** the `web-features` npm package 3.46.0 (`status.baseline`, `baseline_low_date`, `baseline_high_date`), and MDN browser-compat-data on GitHub for Temporal.
- **Behaviour checks:** a short Node script parsing `NaN`, `Infinity` and a JSON object with extra and `"__proto__"` keys through Zod 4.6.7, Valibot 1.5.0 and ArkType 2.2.9.
- **Agent reliability** is a judgement from download share, the amount of public example code, and how much each API changed between versions. It was not measured.

## Sources

Checked 2026-11-12 unless noted.

- React: [`<form>`](https://react.dev/reference/react-dom/components/form); [`useActionState`](https://react.dev/reference/react/useActionState); [`useDeferredValue`](https://react.dev/reference/react/useDeferredValue)
- React Hook Form: [Get started](https://react-hook-form.com/get-started); [releases](https://github.com/react-hook-form/react-hook-form/releases); [v8.0.0-beta.5](https://github.com/react-hook-form/react-hook-form/releases/tag/v8.0.0-beta.5)
- TanStack Form: [Validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation); [UI libraries](https://tanstack.com/form/latest/docs/framework/react/guides/ui-libraries); [releases](https://github.com/TanStack/form/releases)
- Formik: [repository](https://github.com/jaredpalmer/formik)
- Conform: [repository](https://github.com/edmundhung/conform)
- shadcn/ui: [Forms](https://ui.shadcn.com/docs/forms); [Field](https://ui.shadcn.com/docs/components/base/field)
- Conform: [UI libraries](https://conform.guide/integration/ui-libraries)
- shadcn/ui: [Components](https://ui.shadcn.com/docs/components)
- Mantine: [NumberInput](https://mantine.dev/core/number-input/); [Dates, getting started](https://mantine.dev/dates/getting-started/); [Form, schema validation](https://mantine.dev/form/schema-validation/)
- MUI: [Text Field](https://mui.com/material-ui/react-text-field/); [Number Field](https://mui.com/material-ui/react-number-field/) (page shows Material UI v9.5.0); [Date Pickers, getting started](https://mui.com/x/react-date-pickers/getting-started/) (v9.17.0); [Date Picker](https://mui.com/x/react-date-pickers/date-picker/); [mui/mui-x#4399](https://github.com/mui/mui-x/issues/4399)
- Base UI: [Number Field](https://base-ui.com/react/components/number-field)
- GOV.UK Design System: [Text input](https://design-system.service.gov.uk/components/text-input/)
- Zod: [v4 changelog](https://zod.dev/v4/changelog); [compile](https://zod.dev/compile); [releases](https://github.com/colinhacks/zod/releases); [v4.4.0](https://github.com/colinhacks/zod/releases/tag/v4.4.0)
- Valibot: [repository](https://github.com/open-circle/valibot)
- ArkType: [repository](https://github.com/arktypeio/arktype)
- Standard Schema: [standardschema.dev](https://standardschema.dev/); [spec README](https://github.com/standard-schema/standard-schema/tree/main/packages/spec)
- TC39: [Temporal proposal](https://github.com/tc39/proposal-temporal); [finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md); [meeting notes, 2026-03-11](https://github.com/tc39/notes/blob/HEAD/meetings/2026-03/march-11.md#temporal-for-stage-4)
- Apple: [Safari 27.3 beta release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes) (2026-11-03)
- MDN: [`Date.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse) (last modified 2025-07-10); [`Intl.NumberFormat()` constructor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat) (last modified 2026-08-21); [browser-compat-data, Temporal](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Temporal.json)
- web-features: [`temporal`](https://github.com/web-platform-dx/web-features/blob/main/features/temporal.yml) and the `web-features` npm package 3.46.0
- npm registry and download API, queried 2026-11-12

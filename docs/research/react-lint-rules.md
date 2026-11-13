# React lint rules

Research primer for the lint part of [Coding conventions and gates](https://github.com/gartholomew/retirement-planning/issues/14). The question: which React-related ESLint plugins, shareable configs and rules should sit on top of the lint base the owner has already chosen, given that agents write all the code and a human reviews it.

Already decided, and the answer must fit it: a Vite + React single-page app in strict TypeScript (`strict` + `noUncheckedIndexedAccess`) with **React Compiler** on, so reviewed code has no hand-written `useMemo`, `useCallback` or `memo`; MUI 9 with Emotion, MUI X Charts and Date Pickers, and Base UI's `NumberField`; one `useReducer` for state; no router, state, form or CSS library; Vitest and Playwright, no component unit tests ([Tech stack, resolution](https://github.com/gartholomew/retirement-planning/issues/13)). The engine in `src/engine/` gets a `no-restricted-imports` rule that keeps React, MUI and Day.js out. The lint base is ESLint flat config with `typescript-eslint`'s `strictTypeChecked` plus `stylisticTypeChecked`, and Prettier with default settings formats everything.

Every version, date and download count below was checked on **2026-11-13** against the npm registry, the GitHub API and each project's own docs. Every "caught" or "missed" claim was measured in a scratch project (see [Method](#method)). Plugin releases move fast, so re-check anything a decision depends on.

Some terms used below:

- An **ESLint plugin** is an npm package of lint rules. A **shareable config** (or **preset**) is a ready-made list of rules and their severities, usually exported by the plugin itself (`recommended`, `strict`).
- **Flat config** is ESLint's configuration format since ESLint 9: one `eslint.config.js` exporting an array of config objects. The older `.eslintrc` format was removed in ESLint 10, released 2026-02-06 ([release post](https://eslint.org/blog/2026/02/eslint-v10.0.0-released/)), along with long-deprecated rule-context methods such as `context.getFilename()`.
- A **type-aware** (or type-checked) rule asks the TypeScript compiler for the types of expressions, so it can tell a `number` from a `boolean`. It needs `parserOptions.projectService` and is slower than a rule that reads the syntax tree alone.
- A **peer dependency** is a package a plugin expects the project to install itself (here, ESLint). When a plugin's declared peer range leaves out the installed ESLint version, `npm install` stops with an `ERESOLVE` error unless forced.
- **React Compiler** is a Babel plugin that rewrites components at build time to memoise them automatically. It refuses to optimise code that breaks the [Rules of React](https://react.dev/reference/rules), and its checks are also published as lint rules.
- **Fast Refresh** is the dev-server feature that swaps an edited component into the running page without losing its state. It only works when a file exports components and nothing else.
- A **polymorphic prop** lets one component render as a different element. MUI's is `component`: `<Box component="img">` renders an `<img>`.

## Findings

1. **`eslint-plugin-react-hooks` 7.1.1 is the one plugin this project cannot do without.** Its `recommended` preset runs React Compiler's own analysis as lint rules (`set-state-in-effect`, `set-state-in-render`, `refs`, `purity`, `static-components`, `immutability` and more), next to the long-standing `rules-of-hooks` and `exhaustive-deps`. Four of its rules (`preserve-manual-memoization`, `incompatible-library`, `config`, `gating`) exist nowhere else. It is maintained by the React team, supports ESLint 10 since 7.1.0, and **supersedes `eslint-plugin-react-compiler`**, which React tells users to remove and which has not been published since 2025-08-15. In flat config the preset is `reactHooks.configs.flat.recommended`; plain `configs.recommended` is the legacy format.
2. **No published rule bans hand-written `useMemo`, `useCallback` or `memo`.** `@eslint-react` deleted `no-unnecessary-use-memo` and `no-unnecessary-use-callback` in 5.0, and `react-hooks/preserve-manual-memoization` only fires when the compiler cannot keep a manual memo. ESLint's core `no-restricted-imports` does the job in one entry, and it also carries MUI's documented ban on slow barrel imports (`import { Button } from '@mui/material'`).
3. **`@eslint-react/eslint-plugin` 5.30.2 (eslint-react.xyz) adds the most against the agent-mistake list.** In the probe it alone caught a missing `key`, an index `key`, a component defined inside a `.map` callback, `{count && …}` rendering a stray `0` (type-aware), an event listener and a timer never cleaned up, and an expensive `useState` initialiser. Its `strict-type-checked` preset raised no false positives on idiomatic MUI code. But since v3 it **re-implements react-hooks' rules under the same names**, so running both presets reported five mistakes twice. Turning off its copies keeps the compiler's own checks as the authority.
4. **`eslint-plugin-react` (jsx-eslint) 7.37.5 does not work on ESLint 10 as published.** Its last release was 2025-04-03 and its peer range stops at ESLint 9, so `npm install` fails with `ERESOLVE`. Forced in, it crashed on the documented `settings.react.version: 'detect'`. It adds 112 packages, and its useful rules have equivalents in `@eslint-react`. Vite's own ESLint template now points to `eslint-plugin-react-x`, part of `@eslint-react`, instead.
5. **`eslint-plugin-jsx-a11y` 6.10.2 (2024-10-26) has the same ESLint 10 problem; the fork `eslint-plugin-jsx-a11y-x` 0.2.0 does not.** ESLint 9 reached end of life on 2026-08-06. The original forced-installs and runs, but needs `--legacy-peer-deps` or an `overrides` entry and adds 109 packages. The fork, now under the `eslint-community` GitHub organisation, adds 8 and reported exactly the same problems in the probe. With `polymorphicPropName: 'component'` and a short component map in its settings, the fork saw through MUI: `<Box onClick>` and `<Box component="img">` without `alt` were caught. The original takes the same settings but was not run with them.
6. **`eslint-plugin-react-you-might-not-need-an-effect` 1.2.0 caught the one `useEffect` misuse nothing else did:** an effect that runs a parent callback in reaction to a click. It adds one package. Its derived-state rule doubles up with `react-hooks/set-state-in-effect`.
7. **`eslint-plugin-react-refresh` 0.5.7 is cheap and narrow.** One package and one rule, which flags files that export a component alongside anything else, since those break Fast Refresh. It is part of Vite's ESLint template.
8. **`eslint-config-prettier` is not needed.** Its own checker found no rule in any of these configs that Prettier would fight with. typescript-eslint's presets, including `stylisticTypeChecked`, enable no formatting rules, and neither do the React presets. The only "special" rule it flags, `no-unexpected-multiline`, is safe to keep.
9. **Type-aware linting pins TypeScript to 6.0.** TypeScript 7.0 (2026-07-08, the native Go compiler) ships no compiler API, so `typescript-eslint` 8.72.2 accepts only `typescript >=4.8.4 <6.1.0`, and `@eslint-react`'s type-checked rules ride on it. `create-vite`'s ESLint option pins `typescript ~6.0.3` for this reason. A separate `tsc` 7 for builds is possible but optional.
10. **`create-vite` 9.3.4 now scaffolds React apps with Oxlint by default** (since 2026-06-15), with `--eslint` for the ESLint version. Oxlint does not fit the decided base: its React Compiler rules are experimental and off by default, and it is not typescript-eslint.
11. **Package count and rough speed.** The recommended plugins add 51 packages (about 25 MB on disk) to the install, most of them Babel, which React Compiler's build needs anyway; `eslint-plugin-react` and `jsx-a11y` would each add over 100. On speed, only a rough ranking is reliable, because the machine was under heavy unrelated load during every run: `react-hooks` (which compiles each file) and `eslint-plugin-react` were the slowest additions, and `@eslint-react`, `jsx-a11y-x` and `react-refresh` added little that could be told apart from noise.

## Comparison

"Caught" counts the probe's 19 agent-mistake files a plugin reported on its own (see [Method](#method)). "Packages" is what installing the plugin added to a project that already had React, MUI, ESLint 10, typescript-eslint and Prettier (229 packages), with their size on disk. "Lint cost" is only a rough ranking: the machine was under heavy unrelated load while timing, so the runs varied by more than some of the differences between plugins.

| Plugin (version, date) | ESLint 10 and flat config | Maintenance | Type-aware rules | Caught (of 19) | Overlap | MUI false positives | Packages | Lint cost |
|---|---|---|---|---|---|---|---|---|
| **eslint-plugin-react-hooks** 7.1.1 (2026-11-12) | Yes, since 7.1.0; `configs.flat.recommended` | React team, released with the compiler; 117 M downloads a week | None | 5: derived state in effect, setState in render, missing deps, ref in render, impure render. Also a nested component rendered directly, but not one inside `.map` | Same rule names as `@eslint-react` | None seen | 25 (15 MB) | High: runs the compiler per file |
| **@eslint-react/eslint-plugin** 5.30.2 (2026-11-11), `strict-type-checked` | ESLint 10 required; flat only | One maintainer wrote 98% of the last year's commits; 178 releases in 2026; v3, v4 and v5 all in 2026; 2.7 M a week | 5; `no-leaked-conditional-rendering` and `no-unused-props` are in `strict-type-checked` | 10: keys (2), nested component, setState in effect and render, deps, leaked `&&` render, leaked listener and timer, impure render, `useState` misuse. 12 with `immutability` on and `polymorphicPropName: 'component'` | Re-implements 12 react-hooks rules; ships a preset to turn react-hooks' copies off | None seen; `polymorphicPropName: 'component'` made `<Box component="button">` checkable | 16 (2 MB) | Low |
| **eslint-plugin-react** (jsx-eslint) 7.37.5 (2025-04-03) | Peer range stops at ESLint 9; crashed on 10 with `version: 'detect'` | No release in 19 months; ESLint 10 issue [#3977](https://github.com/jsx-eslint/eslint-plugin-react/issues/3977) open; 82 M a week | None | 1: missing key | Most rules have an `@eslint-react` twin | None seen | 112 (23 MB) | High |
| **eslint-plugin-jsx-a11y** 6.10.2 (2024-10-26) | Peer range stops at ESLint 9; ran when forced | No release in two years; ESLint 10 issue [#1075](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/issues/1075) open; 66 M a week | None | 1 file (5 slips) | None | Only checks MUI components once mapped | 109 (27 MB) | Unclear under load |
| **eslint-plugin-jsx-a11y-x** 0.2.0 (2026-05-10) | ESLint 9 and 10; flat `configs.recommended` | Fork under `eslint-community`; 4 releases; 0.5 M a week | None | Same as the original; 2 files once MUI's `component` prop and components were mapped | None | As above | 8 (8 MB, mostly axe-core) | Low |
| **eslint-plugin-react-you-might-not-need-an-effect** 1.2.0 (2026-11-08) | ESLint ≥ 8.40; flat `configs.recommended` | One maintainer; 95 versions published since 2025-04; 1.5 M a week | None | 2: effect used as event handler, derived state | Derived-state rule doubles `react-hooks/set-state-in-effect` | None seen | 1 (0.3 MB) | Unclear under load |
| **eslint-plugin-react-refresh** 0.5.7 (2026-09-14) | ESLint 9 and 10; `configs.vite()` | One maintainer; 30 M a week | None | 1: component and helper exported from one file | None | None seen | 1 (0.04 MB) | Negligible |
| **eslint-plugin-react-compiler** 19.1.0-rc.2 (2025-08-15) | Peer `>=7`; never left release candidate | Superseded by react-hooks | None | not run | All of it is now in react-hooks | not run | 35 | not run |
| **eslint-config-prettier** 10.1.8 (2025-07-20) | Yes | Stable | n/a | n/a | Turns off rules none of these configs enable | n/a | 1 (in the base install) | n/a |

## Recommendation

Use five plugins, scoped to UI files only, plus two core rules:

1. **`eslint-plugin-react-hooks`, `configs.flat.recommended`.** It is React Compiler's own analysis, so lint and build agree on what the compiler will refuse. Keep all its rules, including the ones `@eslint-react` duplicates.
2. **`@eslint-react/eslint-plugin`, `strict-type-checked`**, with its nine duplicates of react-hooks turned off and `@eslint-react/immutability` turned on. It covers keys, nested components, leaked renders, leaked listeners and `useState` misuse, which react-hooks does not. Set `compilationMode: 'infer'` so two rules that only matter without the compiler (`no-unstable-context-value`, `no-unstable-default-props`) stand down, and `polymorphicPropName: 'component'` for MUI.
3. **`eslint-plugin-jsx-a11y-x`, `configs.recommended`**, with MUI's `component` prop and a four-entry component map in its settings. If the fork stalls and the original ships ESLint 10 support, switching back is a rename of the rule prefix.
4. **`eslint-plugin-react-you-might-not-need-an-effect`, `configs.recommended`**, for `useEffect` misuse beyond what react-hooks catches.
5. **`eslint-plugin-react-refresh`, `configs.vite()`.** One package, matching Vite's template.
6. **Core `no-restricted-imports`** banning `useMemo`, `useCallback` and `memo` from `react`, and MUI barrel imports.

Leave out `eslint-plugin-react` (broken on ESLint 10, covered by `@eslint-react`), `eslint-plugin-react-compiler` (superseded) and `eslint-config-prettier` (nothing to turn off). Install `typescript` 6.0.x for linting.

Reasons, in order of weight for this project:

1. **Coverage of the mistake list.** Run as sketched below, the set reported every one of the 19 mistake files in the probe and nothing on the two idiomatic MUI files. No single plugin came close: react-hooks caught 5, `@eslint-react` 10.
2. **One report per mistake, mostly.** Turning off `@eslint-react`'s re-implementations removed the five measured double reports. Two remain and are worth keeping: a derived-state effect is reported by both react-hooks and the effect plugin (each explains a different fix), and a nested component rendered directly is reported by both `react-hooks/static-components` and `@eslint-react/no-nested-component-definitions`, the latter being the only rule that caught a nested component rendered inside `.map`.
3. **Everything installs cleanly on ESLint 10.** No `--legacy-peer-deps`, no `overrides`. ESLint 9 is already past end of life.
4. **Cost is modest.** 51 added packages (about 25 MB), most of them Babel, which React Compiler's build already needs. react-hooks compiling each file is the main added lint time; scoping the React block away from `src/engine/` keeps it off the engine entirely.
5. **The rule that matters most has no plugin.** Banning hand-written memoisation takes one core rule, so it costs nothing and cannot drift with a plugin's release.

Costs to accept:

- **`@eslint-react` churns.** Three major versions shipped in 2026, with rules renamed and removed, and one person writes nearly all of it. Pin it exactly, and read its changelog before upgrading.
- **Many preset rules are warnings.** `exhaustive-deps`, the effect plugin's rules and many `@eslint-react` rules default to `warn`. Run ESLint with `--max-warnings 0` in the gate so a warning blocks like an error, rather than restating each severity.
- **`no-restricted-imports` also bans `import * as React from 'react'`**, because a namespace import could reach the banned names. Named imports are the norm in React 19 code, so this costs nothing in practice.
- **Lint cannot check an icon button's accessible name.** An MUI `IconButton` with no `aria-label` passed every rule tried. Only a runtime check such as axe in the Playwright journeys catches that; the jsx-a11y-x README likewise says to pair its static checks with axe on the rendered page.

### Config sketch

The React-related parts only. The escape-hatch rules (`eslint-comments` descriptions, `ban-ts-comment`) and any Vitest or Playwright blocks are out of scope here. This file ran as written in the probe.

```js
// eslint.config.js
import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import { defineConfig } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import noUnneededEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  { ignores: ['dist'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
  {
    // The UI: every React rule set, kept off the engine so it stays fast and UI-free.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/engine/**'],
    extends: [
      reactHooks.configs.flat.recommended, // React Compiler's own checks
      eslintReact.configs['strict-type-checked'], // keys, nested components, leaks, type-aware render checks
      jsxA11y.configs.recommended, // accessibility on DOM elements and mapped MUI components
      reactRefresh.configs.vite(), // files that break Fast Refresh
      noUnneededEffect.configs.recommended, // effects that should be render code or event handlers
    ],
    languageOptions: { globals: globals.browser },
    settings: {
      // Compiler on: skips no-unstable-context-value and no-unstable-default-props. MUI's polymorphic prop is `component`.
      'react-x': { compilationMode: 'infer', polymorphicPropName: 'component' },
      'jsx-a11y-x': {
        polymorphicPropName: 'component',
        components: { Box: 'div', Button: 'button', IconButton: 'button', Link: 'a' },
      },
    },
    rules: {
      // react-hooks runs React Compiler's own checks; turn off @eslint-react's re-implementations so each mistake is reported once.
      '@eslint-react/rules-of-hooks': 'off',
      '@eslint-react/exhaustive-deps': 'off',
      '@eslint-react/set-state-in-effect': 'off',
      '@eslint-react/set-state-in-render': 'off',
      '@eslint-react/purity': 'off',
      '@eslint-react/static-components': 'off',
      '@eslint-react/use-memo': 'off',
      '@eslint-react/error-boundaries': 'off',
      '@eslint-react/unsupported-syntax': 'off',
      // Off by default; caught state and prop mutation that react-hooks 7.1.1 missed in the probe.
      '@eslint-react/immutability': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              importNames: ['useMemo', 'useCallback', 'memo'],
              message: 'React Compiler memoises. If it mishandles a component, opt out with "use no memo".',
            },
          ],
          patterns: [{ regex: '^@mui/[^/]+$', message: 'Import by path, e.g. @mui/material/Button (MUI docs).' }],
        },
      ],
    },
  },
  {
    // The already-decided engine boundary. Its own block, so its no-restricted-imports does not replace the UI one.
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react/*', 'react-dom', 'react-dom/*', '@mui/*', '@base-ui/*', '@emotion/*', 'dayjs', 'dayjs/*'],
              message: 'The engine must not import UI code.',
            },
          ],
        },
      ],
    },
  },
]);
```

Dev dependencies this adds over the base, pinned exactly: `eslint-plugin-react-hooks@7.1.1`, `@eslint-react/eslint-plugin@5.30.2`, `eslint-plugin-jsx-a11y-x@0.2.0`, `eslint-plugin-react-you-might-not-need-an-effect@1.2.0`, `eslint-plugin-react-refresh@0.5.7`, `globals`. Keep `typescript@~6.0.3` for typescript-eslint.

Two things about flat config the sketch relies on:

- **A later block's rule options replace an earlier block's.** If two blocks that match the same file both give `no-restricted-imports` options, the later block wins outright; only a severity-only entry keeps the earlier options ([ESLint: configure rules](https://eslint.org/docs/latest/use/configure/rules)). That is why the UI block ignores `src/engine/**` and the engine block states its own list.
- **`files` and `ignores` inside a block combine with `extends`.** Each preset listed under `extends` applies only to the files its block matches, so the React rules never run on the engine.

## Details

### eslint-plugin-react-hooks

- **Version and ESLint 10.** 7.1.1 (2026-11-12) is the latest. 7.1.0 "adds ESLint v10 support, improves performance by skipping compilation for non-React files", and 7.1.1 restored a removed rule name as a no-op ([CHANGELOG](https://github.com/react/react/blob/main/packages/eslint-plugin-react-hooks/CHANGELOG.md)). The peer range is `^3.0.0 || … || ^9.0.0 || ^10.0.0` (npm). The React repository now lives at `github.com/react/react`.
- **Presets.** 7.0.0 "slims down presets to just 2 configurations (`recommended` and `recommended-latest`), and all compiler rules are enabled by default" (CHANGELOG). In the installed package, `configs.recommended` and `configs['recommended-latest']` are legacy-format objects (`plugins` is an array); the flat versions are `configs.flat.recommended` and `configs.flat['recommended-latest']`, which is what the [README](https://www.npmjs.com/package/eslint-plugin-react-hooks) and [React Compiler 1.0 post](https://react.dev/blog/2025/10/07/react-compiler-1) show. `recommended-latest` adds only `void-use-memo`, which is moot once `useMemo` is banned.
- **Rules in `recommended`** (from the installed package): `rules-of-hooks` (error), `exhaustive-deps` (warn), and the compiler-derived `static-components`, `use-memo`, `preserve-manual-memoization`, `immutability`, `globals`, `refs`, `set-state-in-effect`, `error-boundaries`, `purity`, `set-state-in-render`, `config`, `gating` (error), plus `incompatible-library` and `unsupported-syntax` (warn). The [rule reference](https://react.dev/reference/eslint-plugin-react-hooks) says "React Compiler diagnostics are automatically surfaced by this ESLint plugin, and can be used even if your app hasn't adopted the compiler yet."
- **Off-by-default rules** include `no-deriving-state-in-effects`, `memo-dependencies`, `exhaustive-effect-dependencies` and `rule-suppression`. In the probe, `no-deriving-state-in-effects` caught the derived-state effect (already caught) but not the effect-as-event-handler case.
- **eslint-plugin-react-compiler.** React's [Compiler 1.0 post](https://react.dev/blog/2025/10/07/react-compiler-1): "If you have already installed `eslint-plugin-react-compiler`, you can now remove it and use `eslint-plugin-react-hooks@latest`." The package is not marked deprecated on npm, but its newest version is still `19.1.0-rc.2` (2025-08-15), while `babel-plugin-react-compiler` is at 1.0.0. Installing it would add 35 packages.
- **What it missed in the probe.** The react.dev page for [`immutability`](https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability) gives "push then set" and "sort inside the setter" as invalid examples. 7.1.1 reported neither, in TypeScript or in plain JSX, and did not report `props.values.sort()` during render either. `static-components` caught a nested component rendered directly but not one rendered inside a `.map` callback. No matching issue was found in the React tracker on 2026-11-13. `@eslint-react/immutability` and `@eslint-react/no-nested-component-definitions` caught all of these, which is why the sketch turns the former on.
- **Cost.** It depends on `@babel/core`, `hermes-parser` and `zod` (it accepts Zod 3 or 4). In the probe it added 25 packages; `@babel/parser` was already there through Emotion. In rough timings it was the costliest addition, alongside `eslint-plugin-react`.

### @eslint-react/eslint-plugin

- **Version and requirements.** 5.30.2 (2026-11-11). Its README sets minimums of Node 20.19.0, ESLint 10.0.0 and TypeScript 5.0.0, and its peer ranges are `eslint: *`, `typescript: *` (npm). It is a unified plugin over `eslint-plugin-react-x`, `-react-jsx`, `-react-rsc`, `-react-dom`, `-react-web-api` and `-react-naming-convention`; the project's [FAQ](https://eslint-react.xyz/docs/faq) recommends the unified plugin "for users who use the presets we provide".
- **Presets.** `recommended` (65 rules), `strict` (73) and their `-typescript` and `-type-checked` variants; `strict-type-checked` has 75 ([presets](https://eslint-react.xyz/docs/presets), counted from the installed package). The type-checked extras are `no-leaked-conditional-rendering` and `no-unused-props`; the [FAQ](https://eslint-react.xyz/docs/faq) adds that `strictNullChecks` "significantly improve[s] the accuracy" of type-aware rules, which `strict` already turns on. `all-type-checked` adds experimental rules such as `immutability`, `refs` and `globals`.
- **Overlap with react-hooks.** v3.0 "ported `eslint-plugin-react-hooks` rules (`rules-of-hooks` and `exhaustive-deps`) _verbatim_" and added compiler-style rules under the same names, plus a `disable-conflict-eslint-plugin-react-hooks` preset "for easier migration from `eslint-plugin-react-hooks`" ([CHANGELOG](https://github.com/Rel1cx/eslint-react/blob/main/CHANGELOG.md)). The [migration guide](https://eslint-react.xyz/docs/migrating-from-eslint-plugin-react-hooks) marks several ports (🟡) as having "verified behavioral divergences from their upstream counterparts" and lists `config`, `gating`, `incompatible-library` and `preserve-manual-memoization` as having no equivalent. That preset turns react-hooks' copies off; this primer recommends the reverse, because react-hooks is the compiler that actually builds the app.
- **Measured duplicates** with both presets on: `set-state-in-effect`, `set-state-in-render`, `exhaustive-deps`, `purity` and `static-components` each reported the same line twice. `refs` did not, because `@eslint-react/refs` is only in `all`.
- **React Compiler setting.** `settings['react-x'].compilationMode` takes `infer`, `annotation`, `syntax` or `all`. In the 5.30.2 source, `no-unstable-context-value` and `no-unstable-default-props` return early when it is `infer` or `all`, the compiler's default mode.
- **MUI.** The default `polymorphicPropName` is `as`. Setting it to `component` let `dom-no-missing-button-type` see that `<Box component="button">` lacks `type`, and raised nothing on `<Button component="a" href>`, `<Link component="button" type="button">` or `<Typography component="h2">`. Neither `sx` nor `slotProps` produced a report in any configuration.
- **Removed rules worth knowing.** v5 removed `no-unnecessary-use-memo`, `no-unnecessary-use-callback`, `no-unused-state` (since re-added as a no-op) and `prefer-destructuring-assignment` (CHANGELOG, v5.0.2-beta.0 and v5.6.0). Agents trained on older docs may still name them; ESLint reports an unknown rule as a config error, which makes the mistake obvious.
- **Maintenance.** 101 releases in 2025 and 178 so far in 2026, including majors v3, v4 (2026-04-01) and v5 (2026-04-29 consolidated release). 2,748 of the 2,798 commits in the year to 2026-11-13 came from one account (GitHub API). About 2.7 million downloads a week for the unified plugin and 2.9 million for `eslint-plugin-react-x` (npm, week to 2026-11-12).
- **Cost.** 16 packages (2 MB), mostly its own sub-packages plus `ts-pattern` and `string-ts`. Its extra lint time was small enough to be lost in the noise of the rough timings.

### eslint-plugin-react (jsx-eslint)

- **Status.** 7.37.5 (2025-04-03) is still the latest release. Its peer range is `^3 || … || ^8 || ^9.7`. The ESLint 10 tracking issue [#3977](https://github.com/jsx-eslint/eslint-plugin-react/issues/3977) is open, the fix PR [#4022](https://github.com/jsx-eslint/eslint-plugin-react/pull/4022) is unmerged, and the `master` branch still declares the ESLint 9 range. Commits did land on `master` in November 2026, so the project is not abandoned, but nothing is released. Commenters on #3977 report moving to `@eslint-react`.
- **Measured.** `npm install` failed with `ERESOLVE`. With `--legacy-peer-deps` it installed 112 packages (mostly `es-abstract`-family polyfills). With `settings.react.version: 'detect'`, ESLint 10 stopped: `TypeError: Error while loading rule 'react/display-name': contextOrFilename.getFilename is not a function`. With an explicit version it ran and caught only the missing key in `recommended`; in rough timings it was as slow an addition as react-hooks.
- **Overlap.** Its rules that matter here have `@eslint-react` equivalents: `jsx-key` / `no-missing-key`, `no-array-index-key`, `no-unstable-nested-components` / `no-nested-component-definitions`, `jsx-no-leaked-render` / `no-leaked-conditional-rendering`, `no-danger` / `dom-no-dangerously-set-innerhtml`. Several of its preset rules duplicate TypeScript: `prop-types`, `no-unknown-property`, `jsx-no-undef`, and `react-in-jsx-scope` is obsolete with the automatic JSX runtime.
- **Vite agrees.** The ESLint variant of `create-vite` 9.3.4 suggests `eslint-plugin-react-x` and `eslint-plugin-react-dom` "for React-specific lint rules" in its generated README (source of `create-vite/dist/index.js`).

### eslint-plugin-jsx-a11y and the -x fork

- **Original.** 6.10.2 (2024-10-26), peer range up to `^9`. It has a `flatConfigs.recommended` export (34 rules). The ESLint 10 issue [#1075](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/issues/1075) is open; on a related issue the maintainer wrote that the project "will certainly continue, and will eventually support v10" ([#1094](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/issues/1094)). ESLint lists v9 as end of life from 2026-08-06 ([version support](https://eslint.org/version-support/)).
- **Fork.** `eslint-plugin-jsx-a11y-x` 0.2.0 (2026-05-10), peer `^9.0.0 || ^10.0.0`, Node `^20.9.0 || >=21.1.0`, now in the `eslint-community` organisation ([repository](https://github.com/eslint-community/eslint-plugin-jsx-a11y-x)). It exports `configs.recommended` (34 rules) and `configs.strict`, drops the long-deprecated `accessible-emoji`, `label-has-for` and `no-onchange`, and renames the prefix and settings key to `jsx-a11y-x` (README, "Migrating"). It replaces the `es-abstract` polyfills with `jsx-ast-utils-x`, which is why it adds 8 packages rather than 109.
- **Measured.** Both reported the same five problems on a plain-DOM file: `alt-text`, `anchor-is-valid`, `click-events-have-key-events`, `label-has-associated-control`, `no-static-element-interactions`. Neither reported anything on MUI components by default. With the fork's settings set to `polymorphicPropName: 'component'` and `components: { Box: 'div', … }`, `<Box onClick>` and `<Box component="img">` without `alt` were caught, and the idiomatic MUI files stayed clean; the original was not run with these settings. The `strict` preset added nothing on the probe and an `IconButton` without `aria-label` was not caught by either preset.

### eslint-plugin-react-you-might-not-need-an-effect

- 1.2.0 (2026-11-08), peer `eslint >=8.40.0`, no dependencies. Nine rules, all `warn` in `recommended` and `error` in `strict`, each named after a section of React's ["You Might Not Need an Effect"](https://react.dev/learn/you-might-not-need-an-effect). Its README positions it beyond react-hooks: "`set-state-in-effect` rule flags synchronous `setState` calls inside effects … However, unnecessary _effects_ go far beyond this."
- In the probe, `no-event-handler` and `no-pass-live-state-to-parent` caught an effect that called a parent's `onSave` when a click counter changed, which nothing else reported. `no-derived-state` doubled `react-hooks/set-state-in-effect` on the derived full-name effect.
- One maintainer; 76 versions published in 2025 and 19 in 2026; 1.5 million downloads a week (npm).

### eslint-plugin-react-refresh

- 0.5.7 (2026-09-14), peer `eslint ^9 || ^10`, no dependencies. One rule, `only-export-components`. `configs.vite()` enables `allowConstantExport` and `allowCompoundComponents`, "which are supported by Vite React plugins" (README). The ESLint variant of `create-vite` uses it.
- It flagged a file exporting a component and a formatting helper. It will also flag the common context-plus-provider-plus-hook file, so such files need splitting. Its value against the mistake list is low (it affects only the dev server), and its cost is nothing measurable.

### eslint-config-prettier and formatting

- typescript-eslint: "Neither typescript-eslint nor ESLint core enable any formatting-related rules in any recommended presets", and it recommends `eslint-config-prettier` only "if you see formatting rules enabled in your ESLint configuration" ([What about formatting?](https://typescript-eslint.io/users/what-about-formatting/)).
- **Measured** with the package's own checker (`npx eslint-config-prettier <file>`), against the base, the full recommended set, and the base plus `eslint-plugin-react` and `jsx-a11y`: "no rules that are unnecessary or conflict with Prettier were found" each time. It listed one special rule, `no-unexpected-multiline` from `@eslint/js`, whose README says it "can usually be used with Prettier without problems". Adding `eslint-config-prettier` would turn that rule off, which gains nothing.
- None of the React plugins compared here ships formatting rules in a preset. `@eslint-react` removed its JSX formatting-style rules (`jsx-shorthand-boolean`, `jsx-shorthand-fragment`) in v4. Re-run the checker whenever a plugin is added.

### typescript-eslint rules that meet React code

These are already in the decided base, but they fire on everyday React code, so the gate decision should expect them:

- **`no-confusing-void-expression`** reported `onClick={() => setOpen(!open)}`, because the arrow returns `setOpen`'s `void`. Its fix adds braces: `onClick={() => { setOpen(!open); }}`. The options `ignoreArrowShorthand` and `ignoreVoidReturningFunctions` relax it; both default to `false` ([rule docs](https://typescript-eslint.io/rules/no-confusing-void-expression/)).
- **`no-misused-promises`** reported `onClick={async () => { await save(); }}`. Its `checksVoidReturn.attributes: false` option turns that off for JSX attributes ([rule docs](https://typescript-eslint.io/rules/no-misused-promises/)). Keeping it on forces the handler to deal with a rejected promise, which suits agent-written code.
- **MUI X Date Pickers need their adapter module imported for types.** Without `@mui/x-date-pickers/AdapterDayjs` in the program, `onChange`'s value was `any` and `no-unsafe-*` and `restrict-plus-operands` reported seven problems on one line; `tsc` itself stayed silent. The one Day.js wrapper component the stack allows will import it anyway, through `LocalizationProvider`.
- **`no-deprecated` does not cover React 19's old APIs.** On a file using `forwardRef`, `useContext` and `<Context.Provider>`, `@typescript-eslint/no-deprecated` reported nothing, because `@types/react` 19.3.0 does not mark them deprecated. `@eslint-react` reported `forwardRef` (`no-forward-ref`) and `useContext` (`no-use-context`) but not `<Theme.Provider>`, so there is no overlap to manage and one gap.
- **TypeScript replaces some React rules outright.** Unknown DOM properties, missing props, wrong prop types and undefined components are type errors under `strict`, so `react/prop-types`, `react/no-unknown-property`, `react/jsx-no-undef` and `@eslint-react/dom-no-unknown-property` add nothing.

### TypeScript 7 and typed linting

- TypeScript 7.0.2 (2026-07-08) is `latest` on npm and is the native Go compiler. Its announcement says it "does not ship with an API", expects "TypeScript 7.1 to ship with a new (and different) API", and offers `@typescript/typescript6` and npm aliases for tools that need the 6.0 API ([Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)).
- typescript-eslint supports `>=4.8.4 <6.1.0` ([dependency versions](https://typescript-eslint.io/users/dependency-versions/)). A TypeScript 7 support request was closed as not planned: "there is no TS 7 API at this time" ([#12518](https://github.com/typescript-eslint/typescript-eslint/issues/12518)); [#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940) tracks it.
- `create-vite`'s ESLint option rewrites `typescript` to `~6.0.3` for the TypeScript template; its default Oxlint template uses `~7.0.2`. For this project, `typescript@6.0.3` under its own name keeps both `tsc -b` and typed linting working; adding TypeScript 7 for faster builds is an optional extra under an alias.

### What Vite and MUI recommend

- **Vite.** `create-vite` 9.3.4 (2026-11-05) generates `.oxlintrc.json` with `react/rules-of-hooks` and `react/only-export-components` and runs `oxlint` ([PR #22638](https://github.com/vitejs/vite/pull/22638), merged 2026-06-15: "The default is to use Oxlint and can be switched to ESLint"). With `--eslint` it writes `js.configs.recommended`, `tseslint.configs.recommended`, `reactHooks.configs.flat.recommended` and `reactRefresh.configs.vite`, and its README suggests `strictTypeChecked`, `stylisticTypeChecked`, `eslint-plugin-react-x` and `eslint-plugin-react-dom`. That is the recommendation above minus a11y and the effect plugin. The template does not turn React Compiler on by default "because of its impact on dev & build performances".
- **Oxlint** implements React Compiler rules natively as "experimental and off by default" and can run ESLint JavaScript plugins ([Oxlint plugins](https://oxc.rs/docs/guide/usage/linter/plugins.html)). It would replace the decided ESLint base rather than add to it, so it is out of scope here.
- **MUI.** Its bundle-size guide says barrel imports "can be up to six times slower" in development and suggests `no-restricted-imports` with `{ "regex": "^@mui/[^/]+$" }` ([Minimizing bundle size](https://mui.com/material-ui/guides/minimizing-bundle-size/)). That pattern allows `@mui/material/Button` and `@mui/material/styles` and blocks `@mui/material` and `@mui/icons-material`. MUI publishes no ESLint plugin for applications; `eslint-plugin-mui` (0.1.1) and `eslint-plugin-material-ui` (1.0.1) are unofficial and untouched since 2022 (npm).

## Method

- **Probe project** in a scratch directory: React 19.3.1, `@mui/material` 9.5.0, `@mui/x-charts` and `@mui/x-date-pickers` 9.18.0, `@base-ui/react` 1.9.0, Zod 4.6.7, Day.js; ESLint 10.14.0, `@eslint/js` 10.0.1, typescript-eslint 8.72.2, TypeScript 6.0.3, Prettier 3.10.1, Node 24.15.0, npm 11.12.1. A `tsconfig.json` with `strict`, `noUncheckedIndexedAccess`, `jsx: react-jsx` and `verbatimModuleSyntax`. Every source file type-checked with `tsc`.
- **Sample code.** 19 small files, each holding one agent mistake: derived state in an effect, setState in render, missing key, index key, hand-written `useMemo`/`useCallback`/`memo`, a nested component inside `.map`, plain-DOM a11y slips, an effect used as an event handler, missing effect dependencies, mutating state and props, `{count && …}`, a ref read during render, a leaked listener and interval, `Date.now()` in render, an async click handler, a component and helper in one file, `useState` misuse, MUI a11y slips, and an MUI barrel import. Plus one file of react.dev's own invalid examples, one of pre-React-19 APIs, two files of idiomatic MUI and React code that should lint clean (`sx`, `component`, `slotProps`, `useReducer`, `useDeferredValue`, MUI X `LineChart` and `DatePicker`, Base UI `NumberField`), and one engine stub. All figures in them are invented.
- **Catch counts** come from ESLint's JSON output: the rule IDs reported per file, under each preset on top of the base.
- **Package counts** come from `npm install --package-lock-only` of each plugin into a copy of the base lockfile (229 packages), counting new lockfile entries.
- **Timing.** 200 files (100 copies each of the two clean files, 20,800 lines), `eslint --no-cache`, wall-clock time, WSL2 on Windows. The machine was under heavy unrelated load throughout, and repeated runs of the same configuration differed by up to half their length, so only the rough ranking in this primer is reported.
- **Sizes** are `du -sk` of each added package's directory in `node_modules`.
- **Maintenance figures** come from the npm registry (`npm view <pkg> time`, the downloads API for the week 2026-11-06 to 2026-11-12) and the GitHub API.

## Not verified

- **Behaviour on the real codebase.** The probe is a few hundred lines; false-positive rates on a real MUI app, especially for `@eslint-react/immutability` (marked experimental) and the effect plugin, are unknown until the app exists.
- **Exact lint speed.** Timings were taken while the machine was under heavy unrelated load, so no figure for the base, any single plugin or the recommended set is reliable. Re-time on an idle machine, or in CI, once the app exists.
- **Editor responsiveness.** How react-hooks' per-file compile feels in an editor was not measured.
- **Why react-hooks 7.1.1 missed react.dev's `immutability` examples.** It may be intended (the docs ahead of the release) or a bug; no issue was found.
- **Oxlint** was not run. Its React rule coverage and type-aware mode (`oxlint-tsgolint`) were taken from its docs and the Vite template only.
- **Whether `eslint-plugin-jsx-a11y` will ship ESLint 10 support**, and when.

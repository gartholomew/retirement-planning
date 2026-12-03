# Coding standards

The conventions no tool enforces. Formatting, lint and types are enforced by `npm run check`; this file covers what review has to catch. Decided in [#14](https://github.com/gartholomew/retirement-planning/issues/14).

## Names

Identifiers use the terms in `GLOSSARY.md`, spelled as it spells them: `balanceDate`, `householdProfile`, `sustainableSpending`. A domain concept the glossary lacks gets its entry in the same change. A glossary concept is never named with a word from its entry's _Avoid_ line: a refusal is never an `error`. Other code may use that word, such as `result` for what a Zod parse returns.

Types and helpers, test code's included, are named with a glossary term or a standard programming term, such as `DeepPartial`, so a reader already knows the concept.

A name says what its value is, in words a reader already knows: `householdBalance`, not `held`, and `shortfallLeft`, not `uncovered`. A name answers "what?" on its own, even where the function around it names the subject: `unrounded` leaves "unrounded what?" and `limit` leaves "limit of what?", so write `unroundedRrspDollarLimit` and `rrspDollarLimit`. A type names what it holds, such as a step's result, not the step: `LimitCheckResult`, not `LimitCheck`. A name with a second reading gets a clearer one: `retirementYears` could mean the years spent retired. A rename retires the old word: once `AccountFlows` became `AccountYear`, no name kept "flows". Narrowing a glossary entry retires the meaning it drops: once the glossary's "Plan" stopped meaning everything one browser keeps, `examplePlan` became `exampleStoredPlan`. Review searches the whole repo, docs included, for each word the change renames or narrows, in every name, comment, test name and doc line that still uses it the old way.

A function that carries out a step, such as applying an action or marking balances as updated, is named with a verb, even when it returns a new value and leaves its input alone: `applyHouseholdAction`, `markBalancesUpdated`, `markBalancesUpdatedAtBalanceDate`. Any other function is named with a noun for the value it returns: `deathsOf`, `balanceDateOf`, `storedPlanOf`.

A name covers everything behind it: a module's or file's name covers all it exports, and a function's name covers all it returns. Adding, moving or splitting an export rechecks its own name and the names of the file and module it lands in.

A type's parts follow the glossary's. A glossary concept cut out of a bigger type is a part that type is missing, so the type gets it as a field: `Levers` began as a `Pick` of three `Scenario` fields, and is now `Scenario`'s `levers`.

## Modules and imports

A module is a directory with an `index.ts`. The index exports the module's public interface, and every other file in the directory is internal. Code outside a module imports only `@/<module>`, never a file inside it. A module nested in another is one of that module's internals: outside `src/engine`, code imports `@/engine`, never `@/engine/scenario`. Inside a module, its files and tests import its internals freely. Any test may also import any module's test helpers directly. An internal file exports only what the rest of its module uses, and the index decides what leaves the module.

A helper stays in the file that uses it until a second file needs it. A one-line literal, such as `{ refusals: [], insideLimits: x }`, is written in place: a helper for it is one more way to do the same thing.

Equal values share a constant only when they're the same thing. Different things that happen to match are each written out, so that changing one leaves the others alone: four default assumptions' source labels read "PAG 2026" today, but each labels a different assumption and can change on its own.

Imports are absolute: `@/` for `src` and `@e2e/` for `e2e`, never a relative path.

The engine's modules import one way: each imports only the ones before it in `engineModulesInImportOrder`, in `eslint.config.js`.

Lint enforces these rules, with `eslint-plugin-boundaries` and `no-restricted-imports`. Its configuration finds modules by their `index.ts`, so a new module needs no change to it, except one directly in `src/engine`: lint fails until it joins the import order.

The engine holds the rules, and the screens hold everything about showing them. An engine limit is the rule's own value, such as a person's career pay, and the slider snaps it to its steps.

## Order within a file

Read top-down, a file goes from most visible to least: what it exports first, then what it keeps private. The one exception is a value built from private values as the file loads, such as a schema assembled from private parts or a config from shared constants. JavaScript can't use a `const` before its line runs, so that value comes after its parts. A private value used only inside functions doesn't count, so it goes at the bottom.

A function reads top-down too. A long body becomes a short list of named parts, like a table of contents, with each part a function below it. A value worked out in steps gives each step its own named line.

## Tests

A test sets every fact its expected values depend on, says in a short comment where a boundary value comes from, and asserts exactly what failed, such as which field was refused. Shared data, such as the example household, fills in only facts a test doesn't depend on. A test names every fact its expected values depend on, by value or by a name that says the fact, such as `noInvestments`, and never inherits one silently from the example household. A test's facts tell its rule apart from the likeliest wrong one: a test that the balance date comes from the balances last updated sets the clock to a month other than the balance date it expects.

A test reads differently from the code it tests. A test that looks almost the same, such as a table of figures the code holds, typed out a second time, or an expected value computed with the code's own expression, is tautological: it passes whenever the two copies match, and fails only when someone edits one and not the other.

A test calls the code through the interface the rest of the app uses, and asserts on what that interface returns, in the shape it returns it. A test that needs its own helper to reach the code, or to reshape its result into a test-only form such as a string, is at the wrong seam.

A rule is tested once, at the deepest seam that owns it. The deepest seam is the deepest interface another module can import. A nested module's functions are its parent's internals, so they're tested through the parent's interface: `scenarioRefusals`, which `scenario` re-exports, directly, and the RRSP dollar limit, which `rules` doesn't export, through the rule book. An outer seam, such as the stored plan's reducer, tests only what it adds, such as applying a rule to every saved scenario in one save.

A value a screen reads, such as a scenario limit, is tested where the interface returns it, not read back out of a refusal.

Test data stays in the file that uses it until a second file needs it. Shared test data that must be valid is built through the check the app uses, such as `householdProfileSchema.parse`, and never gets a test of its own.

A test helper's name says what it gives back: `exampleStoredPlanWith` returns a stored plan, and `savedScenarioWith` builds a saved scenario.

A file groups its tests in `describe` blocks named for what they test, and each test's name finishes the sentence with one claim, the rule the test pins: `describe("a death age")`, `test("is from the age reached in the balance date's year to 120")`. Lint enforces the grouping, and review checks the names.

An e2e spec is named for the feature it tests, such as `e2e/colorScheme.spec.ts`. A new test goes in the spec for the feature it tests, or starts that feature's spec.

Test code ends in `.test.ts`, and a file of test helpers ends in `.helpers.test.ts`, which Vitest doesn't run. Editors then show helpers as test code, and `tsc -b` fails if code outside tests imports any of it: `tsconfig.test.json` checks the tests, and the composite engine and app projects leave them out.

## Sources

Every engine rule, every yearly figure and every reference value a test checks against (a worked example, an official table) cites its primary source beside the code, with a link to the official page: the statute and section on Justice Laws or BC Laws, or the CRA, Service Canada, FCAC or BC page. A rule or figure also gives the tax year it applies to:

```ts
// ITA s.117.1(3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
```

## On-screen text

Text a change adds or edits on screen follows `docs/agents/ui-copy.md`.

## Comments

Comments say why: the rule, the constraint, the surprise. Names and code already say what.

Comments use the plain words of the code and the glossary: the example household _passes validation_; code outside the engine _imports_ it. Each sentence makes one claim and reads without the line above it. A doc comment adds what its name can't say.

A comment's claim holds for every input the code beside it accepts. In a stack, each layer's comments describe the code in that layer.

A comment quotes the on-screen text it names, such as "Next" or "Review", so the label reads as a label and not as a word in the sentence.

Apart from a shortcut's TODO, a comment never cites an issue or pull request number, which means nothing to someone reading the file. It states the reason itself, and a reason too long to repeat names its ADR file in `docs/adr/`.

A shortcut is code that stands in for what the spec asks. Code written for an issue is always a shortcut when it stands in for an item that the issue's "Out of scope" heading leaves to another issue. A shortcut is marked with a TODO, which starts `TODO(<issue URL>): shortcut:`. The TODO's URL links the open issue whose work replaces the shortcut. The TODO then says what the shortcut does and what replaces it: `// TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: runs every scenario as a plain projection, whatever headline it's solved for; solve for the headline.` A shortcut that waits on more than one issue gets one TODO per issue.

An `as` cast or a `@ts-expect-error` carries its reason. For a cast, the reason is the description on its disable comment: `// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- <why the types can't say this>`.

## Dependency versions

Ranges are caret (`^`), except these, which `package.json` can't explain itself:

- **`typescript` and `@typescript/native`**: two npm aliases. `@typescript/native` is TypeScript 7, which runs `tsc -b` and the editor. `typescript` is TypeScript 6 (`~6.0`), there only because typescript-eslint's type-aware rules need its API. Remove the 6 alias, and rename the 7 one to `typescript`, once typescript-eslint supports TypeScript 7.
- **`@eslint-react/eslint-plugin`**: exact. It renames and removes rules in minor releases.
- **`zod`**: exact, as [#13](https://github.com/gartholomew/retirement-planning/issues/13) decided. It guards the stored plan's load boundary, so upgrades are deliberate.

A new runtime dependency needs the owner's approval in its issue first.

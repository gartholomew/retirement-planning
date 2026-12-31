# Coding standards

The conventions review has to catch. Review judges every new or changed name, comment, test name and expression, one by one. `npm run check` enforces formatting, lint, types and unused code, and its messages say how to fix what it finds. Decided in [#14](https://github.com/gartholomew/retirement-planning/issues/14).

## Names

Identifiers use the terms in `GLOSSARY.md`, spelled as it spells them: `balanceDate`, `householdProfile`, `sustainableSpending`. A domain concept the glossary lacks gets its entry in the same change. An entry leaves out the law's rates and amounts, which belong in the code, beside their sources. An entry keeps an age or a date that says who a rule covers or when it applies. A glossary concept is never named with a word from its entry's _Avoid_ line: a refusal is never an `error`. Other code may use that word, such as `result` for what a Zod parse returns.

Types and helpers, test code's included, are named with a glossary term or a standard programming term, such as `DeepPartial`, so a reader already knows the concept.

A name answers "what?" on its own, in words a reader already knows, even where the function around it names the subject: `householdBalance`, not `held`; `shortfallLeft`, not `uncovered`; `unroundedRrspDollarLimit`, not `unrounded`. A type names what it holds, such as a step's result, not the step: `LimitCheckResult`, not `LimitCheck`. An exported name is judged at its import, away from its file: `FlaggedEarningsTableRow`, not `FlaggedRow`. A name with a second reading gets a clearer one: `retirementYears` could mean the years spent retired.

A rename retires the old word, and narrowing a glossary entry retires the meaning it drops: once `AccountFlows` became `AccountYear`, no name kept "flows", and once "Plan" stopped meaning everything one browser keeps, `examplePlan` became `exampleStoredPlan`. Review searches the whole repo, the pull request's body and the open issues for each word the change renames or narrows, in every name, comment, test name, doc line and issue line that still uses it the old way. The spec, [#51](https://github.com/gartholomew/retirement-planning/issues/51), keeps its old words.

A function that carries out a step is named with a verb, even when it returns a new value and leaves its input alone: `applyHouseholdAction`, `markBalancesUpdated`. A boolean, or a function that returns one, is always named as a yes/no question: `isDerivingKey`, `haveAccountsChanged`. Lint misses destructured names, such as those from `useState`, and some whose type is only inferred, such as a callback's parameter. Any other function is named with a noun for the value it returns: `deathsOf`, `storedPlanOf`, `exampleStoredPlanWith`. The noun says what sets the result apart from the input, so a function that fills in, checks or reshapes its input carries out a step: `resolvePersonBlanks`, not `personOf`.

A name that ends in a preposition reads as plain English with its first argument, as `tfsaDollarLimitIn(2027)` does. `inCareerJobIn(2027)` doesn't, so it became `inCareerJobByPerson`.

A name covers everything behind it: a module's or file's name covers all it exports, and a function's name covers all it returns. Adding, moving or splitting an export rechecks its own name and the names of the file and module it lands in.

A type's parts follow the glossary's. A glossary concept cut out of a bigger type is a part that type is missing, so the type gets it as a field: `Levers` began as a `Pick` of three `Scenario` fields, and is now `Scenario`'s `levers`.

Fields that keep travelling together get a type of their own, even when the glossary has no concept for them: a mortgage's balance, rate and payments per year are `InterestTerms`. Such a type groups code, not a concept of the product, so it gets no glossary entry.

## Modules and imports

A module is a directory with an `index.ts`, which exports the module's public interface. Every other file in the directory is internal, a nested module included: outside `src/engine`, code imports `@/engine`, never `@/engine/scenario`. Inside a module, its files import its internals freely, and the Tests section says when its tests may. Any test may import any module's test helpers. An internal file exports only what the rest of its module uses, and the index decides what leaves the module. Only app code counts as using an app file's export: Knip fails one that only tests import. New code goes up with its first caller. New code never tags an export `@internal`, which tells Knip that only tests use it.

Lint enforces these imports, absolute paths (`@/` and `@e2e/`) and the engine modules' one-way import order, and its messages say how to fix a break.

A helper, or test data, stays in the file that uses it until a second file needs it. A one-line literal, such as `{ refusals: [], insideLimits: x }`, is written in place: a helper for it is one more way to do the same thing.

A file in `src/ui` goes in the innermost module that holds every file that uses it: `DialogDrawer` is in `workspace`, since only `Workspace` and `SharePanel` use it.

Values that only happen to match are each written out, and share a constant only when they're the same thing: inflation and wage growth both run from 0% to 6% today, but each is a different assumption's limit and can change on its own.

The engine holds the rules, and the screens hold everything about showing them. An engine limit is the rule's own value, such as a person's career pay, and the slider snaps it to its steps. Screen code draws what a person can see, so the e2e tests reach it through the screen. Code a screen uses whose behaviour the screen can't show, such as `keepOneRequestInFlight`, goes in a module of its own, so its tests have an interface to go through.

A long file is a smell to check, not a fault by itself. Past about 300 lines, review asks whether the file does one job, reads top-down and repeats nothing. A file doing several jobs splits into one file per job, as the household draft check split into its check, the rules for entered values, and the blanks it fills.

## Order within a file

Read top-down, a file goes from most visible to least: what it exports first, then what it keeps private. The exception is a value built from private values as the file loads, such as a schema assembled from private parts: a `const` can't be read before its line runs, so it comes after its parts. A private value used only inside functions goes at the bottom. Lint checks the order of types and functions, but only between one file-level value and the next. Review checks the rest: where values go, and a private type or function that a value separates from an export below it.

A function reads top-down too: a long body becomes a short list of named parts, like a table of contents, each part a function below it. A value worked out in steps gives each step its own named line: `Math.min(Math.max(yearTurning65, retirementYear ?? yearTurning65), yearTurning71)` hides two, a missing retirement date and the later of two years.

## Tests

A test sets every fact its expected values depend on, by value or by a name that says the fact, such as `noInvestments`; shared data, such as the example household, fills in only the facts it doesn't depend on. A short comment says where a boundary value comes from. The facts tell the rule apart from the likeliest wrong one: a test that the balance date comes from the balances last updated sets the clock to a month other than the balance date it expects. The test asserts exactly what failed, such as which field was refused.

A test reads differently from the code it tests. One that looks almost the same, such as a table of figures the code holds typed out a second time, or an expected value computed with the code's own expression, is tautological: it fails only when someone edits one copy and not the other.

A test calls the code through the interface the rest of the app uses, and asserts on what that interface returns, in the shape it returns it: a value a screen reads, such as a scenario limit, is tested where the interface returns it, not read back out of a refusal. A test that needs its own helper to reach the code, or to reshape its result into a test-only form such as a string, is at the wrong seam.

A rule is tested once, at the deepest seam that owns it: the deepest interface another module can import. So a nested module is tested through its parent's interface: `scenarioRefusals` directly, since `scenario` re-exports it, and the RRSP dollar limit, which `ruleBook` keeps internal, through the rule book. An outer seam, such as `StoredPlanStore`, tests only what it adds, such as applying a rule to every saved scenario in one save.

An internal function, one its module's index doesn't export, is tested directly only for what no public interface shows: one stored plan version's upgrade, a schema's shape, or which value was refused where the interface says only "refused". A test may still import an internal to set up its facts, such as `memoryStorage`.

A change that takes a function out of its module's index moves its tests to an interface that's still public, or marks them with a TODO for the issue that will. The exception to the deepest seam is a function that becomes public later: it doesn't move them back.

Shared test data that must be valid is built through the check the app uses, such as `householdDraftCheck`, and never gets a test of its own.

A file groups its tests in `describe` blocks named for what they test, and each test's name finishes the sentence with one claim, the rule the test pins: `describe("a death age")`, `test("is from the age reached in the balance date's year to 120")`. A test's name leaves nothing for the reader to fill in: "a year with more than one row", not "more than one". A `test.each` name gives a fixed amount in words, such as "100 dollars", because Vitest reads `$` and a digit as a placeholder.

An e2e test is a Playwright test that takes one path through the planner, from opening it to an outcome, such as exploring the example household or opening a plan link. It runs in a real browser against the production image, and fails on any console error or accessibility violation. It's always called an e2e test, never a journey, browser test, UI test or scenario.

An e2e test goes in the spec for its feature, such as `e2e/colorScheme.spec.ts`, or starts that feature's spec. It runs at every screen size, and skips one only where the screen lacks what it tests, such as "Hide levers" on a phone. A sheet that's in the way gets closed first, as `closeLevers` does.

Test code ends in `.test.ts`, and a file of test helpers ends in `.helpers.test.ts`, which Vitest doesn't run. Editors then show helpers as test code, and `tsc -b` fails if code outside tests imports any of it.

## Sources

Every engine rule, every yearly figure and every reference value a test checks against (a worked example, an official table) cites its primary source beside the code, with a link to the official page: the statute and section on Justice Laws or BC Laws, or the CRA, Service Canada, FCAC or BC page. A rule or figure also gives the tax year it applies to:

```ts
// ITA s.117.1(3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
```

A link also covers later citations in the same file to anything on the page it opens. A Justice Laws page holds one section, so each section cited gets a link. BC Laws holds a whole act on one page, so one link covers the act.

A rule of law the code leaves out, and that could change the results of a household the planner accepts, is named beside the code that would apply it: its section, who it affects, and the most it changes a year's figures. If an open issue will add it, it's a shortcut and gets that issue's TODO.

Justice Laws refuses automated requests. `python3 scripts/law_section.py C-8 "19(d)" "schedule 2"` prints what a citation names, from Justice Canada's XML copy of the same text: here the CPP Act's section 19(d) and Schedule 2. The citation still links the Justice Laws page.

Arithmetic that follows from the glossary's definitions, such as compounding a return or working out the real return, needs no source, and neither does a worked example of it.

A default assumption's source is data the screen shows, as `docs/agents/ui-copy.md` describes. It is the citation for the default and for each figure it names, such as the smallest prepayment, so no comment repeats it.

## On-screen text

Text a change adds or edits on screen follows `docs/agents/ui-copy.md`.

## Styling

Styling and theming follow MUI's guides for Material UI 9: `.claude/skills/material-ui-styling/AGENTS.md` and `.claude/skills/material-ui-theming/AGENTS.md`. Where a guide and this file disagree, this file wins.

## Comments

Comments say why: the rule, the constraint, the surprise. A doc comment adds what its name can't say.

Beyond what the Sources section asks for, a comment gives the one reason its reader needs, usually in one to three lines. An untrue or unclear claim is cut or narrowed before words are added.

Comments are written for a reader who has only the file, never the issue, pull request or conversation behind it. They use the plain words of the code and the glossary: the example household _passes validation_; code outside the engine _imports_ it. Each sentence makes one claim and reads without the line above it, leaving nothing for the reader to fill in: "once there are no refusals", not "once there are none". A pronoun has only one thing it could mean; otherwise the sentence repeats the noun. A comment quotes the on-screen text it names, such as "Next" or "Review", so the label reads as a label and not as a word in the sentence.

A comment's claim holds for every input the code beside it accepts. In a stack, each layer's comments describe the code in that layer.

A comment states its reason itself, and a reason too long to repeat names its ADR file in `docs/adr/`. Issue and pull request numbers mean nothing to someone reading the file, so only a shortcut's TODO cites one.

A shortcut is code that stands in for what the spec asks, always including an item the issue's "Out of scope" heading leaves to another issue. It's marked `TODO(<URL of the open issue whose work replaces it>): shortcut: <what it does>; <what replaces it>`, one TODO per issue it waits on: `// TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: runs every scenario as a plain projection, whatever headline it's solved for; solve for the headline.`

An `as` cast or a `@ts-expect-error` carries its reason. For a cast, the reason is the description on its disable comment: `// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- <why the types can't say this>`.

## Dependency versions

Ranges are caret (`^`), except these, which `package.json` can't explain itself:

- **`typescript` and `@typescript/native`**: two npm aliases. `@typescript/native` is TypeScript 7, which runs `tsc -b` and the editor. `typescript` is TypeScript 6 (`~6.0`), there only because typescript-eslint's type-aware rules need its API. Remove the 6 alias, and rename the 7 one to `typescript`, once typescript-eslint supports TypeScript 7.
- **`@eslint-react/eslint-plugin`**: exact. It renames and removes rules in minor releases.
- **`zod`**: exact, as [#13](https://github.com/gartholomew/retirement-planning/issues/13) decided. It checks each stored plan a browser opens, once the stored plan is upgraded to the current schema version. A Zod release that checks differently could refuse a stored plan that opened before, so moving to a new release is a deliberate change.

A new runtime dependency needs the owner's approval in its issue first.

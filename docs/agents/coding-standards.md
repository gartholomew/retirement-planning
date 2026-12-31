# Coding standards

The conventions review has to catch. Review judges every new or changed name, comment, test name and expression, one by one. `npm run check` enforces formatting, lint, types and unused code, and its messages say how to fix what it finds.

A new rule sharpens the nearest rule here, and gets its own paragraph only when none is near.

## Names, test names and comments stand alone

Each makes sense by itself, in words a reader already knows. It leaves nothing to fill in, and has only one reading.

- **A name** answers "what?" on its own, even where the function around it names the subject: `householdBalance`, not `held`; `unroundedRrspDollarLimit`, not `unrounded`. An exported name is judged at its import, away from its file: `FlaggedEarningsTableRow`, not `FlaggedRow`. A name with a second reading gets a clearer one: `retirementYears` could mean the years spent retired. Types and helpers, test code's included, are named with a glossary term or a standard programming term, such as `DeepPartial`.
- **A test name**, read after its `describe` names: "a year with more than one row", not "more than one".
- **A comment** is for a reader who has only the file, never the issue, pull request or conversation behind it. Each sentence makes one claim and reads without the line above it, leaving nothing for the reader to fill in: "once there are no refusals", not "once there are none". A pronoun has only one thing it could mean; otherwise the sentence repeats the noun.

## Names

Identifiers use the terms in `GLOSSARY.md`, spelled as it spells them. A glossary concept is never named with a word from its entry's _Avoid_ line: a refusal is never an `error`. Other code may use that word, such as `result` for what a Zod parse returns.

A domain concept the glossary lacks gets its entry in the same change. An entry keeps an age or a date that says who a rule covers or when it applies, and leaves out the law's rates and amounts, which belong in the code, beside their sources.

A rename retires the old word, and narrowing a glossary entry retires the meaning it drops. Review searches the whole repo, the pull request's body and the open issues for each word the change renames or narrows, in every name, comment, test name, doc line and issue line that still uses it the old way. The spec, [#51](https://github.com/gartholomew/retirement-planning/issues/51), keeps its old words.

What a function does decides its name:

- **It carries out a step**, even when it returns a new value and leaves its input alone: a verb, `markBalancesUpdated`. Filling in, checking or reshaping its input is a step: `resolvePersonBlanks`, not `personOf`.
- **It returns a boolean**: a yes/no question, `haveAccountsChanged`. So is the name of any boolean. Lint misses destructured names, such as those from `useState`, and some whose type is only inferred, such as a callback's parameter.
- **It does neither**: a noun for the value it returns, which says what sets that value apart from the input, `deathsOf`.

A name that ends in a preposition reads as plain English with its first argument, as `tfsaDollarLimitIn(2027)` does and `inCareerJobIn(2027)` doesn't.

A name covers everything behind it: a module's or file's name covers all it exports, and a function's name covers all it returns. A type names what it holds, such as a step's result, not the step: `LimitCheckResult`, not `LimitCheck`. Adding, moving or splitting an export rechecks its own name and the names of the file and module it lands in.

A type's parts follow the glossary's. A glossary concept cut out of a bigger type is a part that type is missing, so the type gets it as a field: `Scenario`'s `levers`, not a `Pick` of three `Scenario` fields. Fields that keep travelling together get a type of their own, even when the glossary has no concept for them: a mortgage's balance, rate and payments per year are `InterestTerms`. Such a type groups code, not a concept of the product, so it gets no glossary entry.

## Modules and imports

A module is a directory with an `index.ts`, which exports the module's public interface. Every other file in the directory is internal, a nested module included. An internal file exports only what the rest of its module uses. New code goes up with its first caller, which for app code is in the app, and never tags an export `@internal`, which tells Knip that only tests use it.

A helper, or test data, stays in the file that uses it until a second file needs it. A one-line literal, such as `{ refusals: [], insideLimits: x }`, is written in place.

A file in `src/ui` goes in the innermost module that holds every file that uses it: `DialogDrawer` is in `workspace`, since only `Workspace` and `SharePanel` use it.

Values that only happen to match are each written out, and share a constant only when they're the same thing: inflation and wage growth both run from 0% to 6% today, but each limit can change on its own.

The engine holds the rules, and the screens hold everything about showing them: an engine limit is the rule's own value, such as a person's career pay, and the slider snaps it to its steps. The e2e tests reach screen code through the screen. Code a screen uses whose behaviour the screen can't show, such as `keepOneRequestInFlight`, goes in a module of its own, so its tests have an interface to go through.

Past about 300 lines, review asks whether a file does one job, reads top-down and repeats nothing. A file doing several jobs splits into one file per job; length alone is no fault.

## Order within a file

Read top-down, a file goes from most visible to least: what it exports, then what it keeps private, then the private values used only inside functions. A value built from private values as the file loads, such as a schema assembled from parts, comes after its parts. Lint misses where values go, and a private type or function that a value separates from an export below it.

A function reads top-down too: a long body becomes a short list of named parts, each part a function below it. A value worked out in steps gives each step its own named line: `Math.min(Math.max(yearTurning65, retirementYear ?? yearTurning65), yearTurning71)` hides two, a missing retirement date and the later of two years.

## Tests

A test sets every fact its expected values depend on, by value or by a name that says the fact, such as `noInvestments`; shared data, such as the example household, fills in only the rest. A short comment says where a boundary value comes from. The facts tell the rule apart from the likeliest wrong one: a test that the balance date comes from the balances last updated sets the clock to a month other than the balance date it expects. The test asserts exactly what failed, such as which field was refused.

A test that looks almost the same as the code it tests is tautological: a table of the code's figures typed out a second time, or an expected value computed with the code's own expression, fails only when someone edits one copy and not the other.

A rule is tested once, at the deepest seam that owns it: the deepest interface another module can import. So a nested module is tested through its parent's interface: `scenarioRefusals` directly, since `scenario` re-exports it, and the RRSP dollar limit, which `ruleBook` keeps internal, through the rule book. An outer seam, such as `StoredPlanStore`, tests only what it adds, such as applying a rule to every saved scenario in one save.

A test asserts on what the interface returns, in the shape it returns it: a scenario limit where it's returned, not read back out of a refusal. A test that needs its own helper to reach the code, or to reshape its result into a test-only form such as a string, is at the wrong seam.

An internal function, one its module's index doesn't export, is tested directly only for what no public interface shows: one stored plan version's upgrade, a schema's shape, or which value was refused where the interface says only "refused". A test may still import an internal to set up its facts, such as `memoryStorage`. A function that leaves its module's index takes its tests to an interface that's still public, or marks them with a TODO for the issue that will. One that becomes public later doesn't move them back.

Shared test data that must be valid is built through the check the app uses, such as `householdDraftCheck`, and never gets a test of its own.

A file groups its tests in `describe` blocks named for what they test, and each test's name finishes the sentence with one claim, the rule the test pins: `describe("a death age")`, `test("is from the age reached in the balance date's year to 120")`.

An e2e test takes one path through the planner, from opening it to an outcome, such as opening a plan link. It's always called an e2e test, never a journey, browser test, UI test or scenario. It goes in the spec for its feature, such as `e2e/colorScheme.spec.ts`, or starts that feature's spec. It runs at every screen size, and skips one only where the screen lacks what it tests, such as "Hide levers" on a phone. A sheet that's in the way gets closed first, as `closeLevers` does. A spec imports `test` from `@e2e/fixtures`, which fails a test on a console error, and calls `expectAccessible` on each main screen its feature adds.

Test code ends in `.test.ts`, and a file of test helpers ends in `.helpers.test.ts`, which Vitest doesn't run.

## Sources

Every engine rule, every yearly figure and every reference value a test checks against (a worked example, an official table) cites its primary source beside the code, with a link to the official page: the statute and section on Justice Laws or BC Laws, or the CRA, Service Canada, FCAC or BC page. A rule or figure also gives the tax year it applies to:

```ts
// ITA s.117.1(3), 2026: https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
```

A link also covers later citations in the same file to anything on the page it opens. A Justice Laws page holds one section, so each section cited gets a link. BC Laws holds a whole act on one page, so one link covers the act.

A rule of law the code leaves out, and that could change the results of a household the planner accepts, is named beside the code that would apply it: its section, who it affects, and the most it changes a year's figures. If an open issue will add it, it's a shortcut and gets that issue's TODO.

Justice Laws refuses automated requests: `python3 scripts/law_section.py C-8 "19(d)" "schedule 2"` prints what a citation names, here from the CPP Act. The citation still links the Justice Laws page.

Arithmetic that follows from the glossary's definitions, such as compounding a return, needs no source, and neither does a worked example of it.

A default assumption's source is data the screen shows, as `docs/agents/ui-copy.md` describes. It is the citation for the default and for each figure it names, so no comment repeats it.

## On-screen text

Text a change adds or edits on screen follows `docs/agents/ui-copy.md`.

## Styling

Styling and theming follow MUI's guides for Material UI 9: `.claude/skills/material-ui-styling/AGENTS.md` and `.claude/skills/material-ui-theming/AGENTS.md`. Where a guide and this file disagree, this file wins.

## Comments

Comments say why: the rule, the constraint, the surprise. A doc comment adds what its name can't say. Beyond what the Sources section asks for, a comment gives the one reason its reader needs, usually in one to three lines.

A comment's claim holds for every input the code beside it accepts. An untrue or unclear claim is cut or narrowed before words are added. In a stack, each layer's comments describe the code in that layer.

Comments use the plain words of the code and the glossary: the example household _passes validation_; code outside the engine _imports_ it. A comment quotes the on-screen text it names, such as "Next" or "Review".

A comment states its reason itself, and a reason too long to repeat names its ADR file in `docs/adr/`. Only a shortcut's TODO cites an issue or pull request number.

A shortcut is code that stands in for what the spec asks, always including an item the issue's "Out of scope" heading leaves to another issue. It's marked `TODO(<URL of the open issue whose work replaces it>): shortcut: <what it does>; <what replaces it>`, one TODO per issue it waits on.

An `as` cast carries its reason on its disable comment: `// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- <why the types can't say this>`.

## Dependency versions

Ranges are caret (`^`), except these, which `package.json` can't explain itself:

- **`typescript` and `@typescript/native`**: two npm aliases. `@typescript/native` is TypeScript 7, which runs `tsc -b` and the editor. `typescript` is TypeScript 6 (`~6.0`), there only because typescript-eslint's type-aware rules need its API. Remove the 6 alias, and rename the 7 one to `typescript`, once typescript-eslint supports TypeScript 7.
- **`@eslint-react/eslint-plugin`**: exact. It renames and removes rules in minor releases.
- **`zod`**: exact, as [#13](https://github.com/gartholomew/retirement-planning/issues/13) decided. It checks each stored plan a browser opens, so a release that checks differently could refuse one that opened before. Moving to a new release is a deliberate change.

A new runtime dependency needs the owner's approval in its issue first.

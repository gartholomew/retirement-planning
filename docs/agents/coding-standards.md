# Coding standards

The conventions no tool enforces. Formatting, lint and types are enforced by `npm run check`; this file covers what review has to catch. Decided in [#14](https://github.com/gartholomew/retirement-planning/issues/14).

## Names

Identifiers use the terms in `GLOSSARY.md`, spelled as it spells them: `balanceDate`, `householdProfile`, `sustainableSpending`. A word on a glossary entry's _Avoid_ line is never an identifier.

## Modules and imports

A module is a directory with an `index.ts`. The index exports the module's public interface, and every other file in the directory is internal. Code outside a module imports only `@/<module>`, never a file inside it. A module nested in another is one of that module's internals: outside `src/engine`, code imports `@/engine`, never `@/engine/schema`. Inside a module, its files and tests import its internals freely. An internal file exports only what the rest of its module uses, and the index decides what leaves the module.

Imports are absolute: `@/` for `src` and `@e2e/` for `e2e`, never a relative path.

Lint enforces both rules, with `eslint-plugin-boundaries` and `no-restricted-imports`. Its configuration finds modules by their `index.ts`, so a new module needs no change to it.

## Order within a file

Read top-down, a file goes from most visible to least: what it exports first, then what it keeps private. The one exception is a value built from private values as the file loads, such as a schema assembled from private parts or a config from shared constants. JavaScript can't use a `const` before its line runs, so that value comes after its parts. A private value used only inside functions doesn't count, so it goes at the bottom.

## Tests

A test sets every fact its expected values depend on, says in a short comment where a boundary value comes from, and asserts exactly what failed, such as which field was refused. Shared data, such as the example household, fills in only facts a test doesn't depend on.

Test code ends in `.test.ts`, and a file of test helpers ends in `.helpers.test.ts`, which Vitest doesn't run. Editors then show helpers as test code, and `tsc -b` fails if code outside tests imports any of it: `tsconfig.test.json` checks the tests, and the composite engine and app projects leave them out.

## Sources

Every engine rule and every yearly figure cites its primary source and the tax year it applies to, beside the code: the statute and section, or the CRA, Service Canada or BC page, for example `// ITA s.117.1(3), 2026`.

## Comments

Comments say why: the rule, the constraint, the surprise. Names and code already say what.

A comment never cites an issue or pull request number, which means nothing to someone reading the file. It states the reason itself, and a reason too long to repeat names its ADR file in `docs/adr/`.

An `as` cast or a `@ts-expect-error` carries its reason. For a cast, the reason is the description on its disable comment: `// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- <why the types can't say this>`.

## Dependency versions

Ranges are caret (`^`), except these, which `package.json` can't explain itself:

- **`typescript` and `@typescript/native`**: two npm aliases. `@typescript/native` is TypeScript 7, which runs `tsc -b` and the editor. `typescript` is TypeScript 6 (`~6.0`), there only because typescript-eslint's type-aware rules need its API. Remove the 6 alias, and rename the 7 one to `typescript`, once typescript-eslint supports TypeScript 7.
- **`@eslint-react/eslint-plugin`**: exact. It renames and removes rules in minor releases.
- **`zod`**: exact, as [#13](https://github.com/gartholomew/retirement-planning/issues/13) decided. It guards the plan's load boundary, so upgrades are deliberate.

A new runtime dependency needs the owner's approval in its issue first.

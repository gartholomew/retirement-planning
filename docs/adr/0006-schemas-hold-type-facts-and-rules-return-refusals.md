# Zod schemas hold only type facts, and rules return refusals

A Zod schema says only what type each value has and the range a single field can take, such as a balance of $0 or more. Every rule that relates one value to another is a function that returns its refusals, such as `householdProfileRefusals` and `scenarioRefusals`. A rule reads data of its schema's type, so a check of unknown data runs the schema first and the rules only on data the schema accepts. It then returns its refusals beside the value, as `storedPlanCheck` does for the stored plan.

## Considered options

- **Rules run inside the schemas, as refinements:** each refinement turns a rule's refusals into Zod issues, so a single `parse` checks everything, and the stored plan, saving and the shared test households all used it. But a screen needs the refusals with their reasons, so the same rules ran a second way too. Keeping both ways took an unrefined copy of the household profile schema, a file of its own for the profile's cross-field rules so the schema could import them without an import cycle, and a test that only pinned the refinement. A Zod issue can only hold a reason as text, so a refusal's reason came back as JSON, and a saved scenario's type fault came back twice: as Zod's issue, then as the same refusal in JSON.

## Consequences

- A schema's own `parse` no longer says whether data is valid: only its check does. Code that needs valid data, such as loading, saving and the shared test households, goes through the check.
- Each check adds its part's path to the refusals of the rules it runs, so a refusal's path starts where that check starts.

Decided in [Stored plan check](https://github.com/gartholomew/retirement-planning/issues/286).

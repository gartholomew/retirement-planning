# Engine tests build each input with its own helper

An engine test builds its household profile with `exampleProfileWith` and its scenario with `newScenarioWith(profile, ...)`, and names each fact it depends on, by value or by a named fact such as `bothRetired`. A fact that touches both inputs is set in the profile. The scenario then follows it, because `newScenario` fills in what the planner works out from the profile, such as a retired person's missing retirement date. With the scenario already built from the profile, one helper for both inputs would save about a line per test.

## Considered options

- **One call that builds the profile and scenario together**, so a named fact can set fields in both. The facts it would still merge are each person's retirement year and each death year. The projection reads a retirement year from the scenario alone, and the profile's `retired` only keeps the two consistent. It costs a third helper, facts in two shapes, and a profile and scenario handed to `runScenario` as a pair.
- **A death given as the year it falls in**, with the death ages worked out from the profile's birth years. It would save about four lines and a comment in each test that depends on a death year. The setup code would reverse the engine's rule that a person dies at the end of the year they reach their death age. Tests keep birth dates and death ages, with a comment giving the year.

Decided after [Name each fact an engine test depends on, in fewer lines](https://github.com/gartholomew/retirement-planning/issues/174).

# Scenario check rules return their refusals and their value together

Each scenario check rule that brings a value inside its scenario limits returns two things together, as a `LimitCheckResult<T>`: its refusals, and its value inside the limits. Nothing is passed down to collect refusals on the side. TypeScript then makes each of these rules state its refusals, so one with nothing to refuse writes `refusals: []`. Knock-on changes come from comparing the scenario as given with the scenario inside its limits, so no rule lists its own changes either.

## Considered options

- **A recorder passed down beside each value**, as the first version of [feat(plan): bring saved scenarios' levers and assumptions back inside their limits](https://github.com/gartholomew/retirement-planning/pull/207) did: each function returns its value and records its change on the side. A value changed without the recorder goes unlisted, and nothing notices.
- **A list of knock-on changes, written back into the scenario:** no value changes without being listed. But TypeScript can't check where each change is written, so a cast stands in for the type check, and only tests catch a wrong write.
- **One checker per part, collecting refusals as the rules run:** it would remove the helpers that put results together. But a rule could change a value and forget to refuse it, and only a test of that refusal would notice.

## Consequences

- The scenario check needs helpers that put results together, such as `recordCheck` for a record's values and `listCheck` for a list of one-time events.
- `recordCheck` and `valueCheckByKey` each end in a cast, because `Object.fromEntries` types its keys as strings.
- One function compares the two scenarios and lists each knock-on change. It has two casts, because it takes a value of any type. These casts are safer than the cast in the list design above: this function only lists changes, and never writes a value into the scenario.

Decided in [Apply knock-on changes with type checks and without passing a recorder down](https://github.com/gartholomew/retirement-planning/issues/218) and [Refuse a value and bring it back inside with one rule](https://github.com/gartholomew/retirement-planning/issues/219), and kept in the review of [refactor(engine): refuse a value and bring it back inside its limits in one walk](https://github.com/gartholomew/retirement-planning/pull/238).

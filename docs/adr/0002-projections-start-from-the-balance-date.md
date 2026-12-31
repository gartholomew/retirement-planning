# Projections start from the balance date

A household's balances, contribution room and mortgage balance are true only on the day they are entered. So the app stamps the household profile with the month they were last saved (the balance date), and the engine starts every projection at the end of that month, never from the clock. The opening year runs from there to the next 31 December, 1 to 12 months: its regular flows are worked out at yearly rates and scaled to its months, its tax is the tax on a year of that regular income scaled the same way, and one-time items land in it whole, with their tax on top. Results then change only when the household or the yearly figures change, a plan link reproduces exactly, and accuracy doesn't depend on the month the planner is used.

## Considered options

- **The whole current year from today's balances:** counts the months already gone twice, since their saving and growth are already in the balances.
- **The next 1 January:** leaves out up to 12 months of saving, growth and mortgage payments. For an invented household with $400,000 invested at 4.8% saving $30,000 a year, that is about $45,000 when the planner is used in February, and nothing in December.
- **Reading the clock at every run:** the same balances are treated as a month newer each month, so results drift with no edits, and a link opened later differs from what its sender saw.

## Consequences

- Every engine module handles an opening year of fewer than 12 months.
- No outside reference gives the tax of a short opening year, because tax calculators cover whole years. The tests compare it with the same share of a calculator's tax for the whole year.
- Flagging stale balances is the UI's job.

Decided in [Engine shape and yearly rule data](https://github.com/gartholomew/retirement-planning/issues/46).

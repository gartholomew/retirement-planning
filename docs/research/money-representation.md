# Representing money in the projection engine

Research primer on how the projection engine should hold amounts of money: plain JavaScript numbers, integer cents, a decimal library, `BigInt`, or the proposed TC39 `Decimal`. It builds on the "Tech stack" ticket (#13), which fixed TypeScript, Vite, Vitest and a pure, synchronous engine. It feeds ticket #20 ("Establishing that the engine is right"), which has to decide how much disagreement with a reference is acceptable.

Sources were checked on 2026-11-12. The federal statutes and regulations were current to 2026-10-19 on Justice Laws, and the BC *Income Tax Act* to 2026-11-10 on BC Laws. Library versions are the npm `latest` tags on that date. Figures marked **computed here** come from small scripts run under Node 24.15.0 (V8) on a desktop Intel i7-7700K. Treat their absolute timings as rough and their ratios as the finding. Every household figure is invented.

Some terms used throughout:

- A **double** is an IEEE 754 binary64 floating-point number, JavaScript's `number` type. It holds about 15 to 17 significant decimal digits, and every arithmetic result is rounded to the nearest representable value ([MDN, Number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number#number_encoding)).
- **Minor units** are the smallest unit of a currency: cents for the Canadian dollar. "Integer cents" means storing $12.34 as `1234`.
- A **decimal library** stores numbers as decimal digits, so 0.1 is exact. Examples are decimal.js, big.js and bignumber.js.
- **Half-up rounding** sends a tie (exactly halfway) to the higher value, which is what Canadian statutes specify ("or, where it is equidistant from two such consecutive multiples, to the higher thereof"). **Half-even** sends a tie to the even neighbour.
- **Bisection** is a solver that halves an interval each step. The engine will use it for **sustainable spending** (the highest retirement spending that lasts until the last death), the **earliest retirement date** and the **required return**. These terms are defined in `GLOSSARY.md`.
- **Baseline Widely available** is the web-features status for a feature that has worked in all major browsers for at least 30 months.

## Findings

1. **No authority I found says doubles are wrong for an estimate.** The warnings are about results that must be exact in decimal. Python's documentation says float error is "no more than 1 part in 2\*\*53 per operation. That's more than adequate for most tasks", and recommends its `decimal` module for "accounting applications which have strict equality invariants" ([Python tutorial](https://docs.python.org/3/tutorial/floatingpoint.html), [decimal module](https://docs.python.org/3/library/decimal.html)). MDN's advice is to never compare doubles with `===` and to use a tolerance "appropriate for the magnitude and accuracy of the numbers you are comparing" ([MDN, Number.EPSILON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON#testing_equality)). Excel, where most financial projections are built, stores and calculates in doubles ([Microsoft Learn](https://learn.microsoft.com/en-us/troubleshoot/microsoft-365-apps/excel/floating-point-arithmetic-inaccurate-result)).
2. **TC39 Decimal is still at Stage 1 and cannot be planned on.** It reached Stage 1 in February 2020. Three bids for Stage 2 in 2024 did not advance it. Its latest plenary update, in July 2026, ended with "major concerns with the current Object API and not being primitive" and "major concerns from browsers to introduce the proposal as a Primitive" ([TC39 notes, 2026-07-22](https://github.com/tc39/notes/blob/HEAD/meetings/2026-07/july-22.md#decimal-stage-1-update)). No browser ships it and there is no maintained polyfill. The companion Amount proposal is at Stage 2, but Amount "deliberately does *not* perform arithmetic" ([proposal README](https://github.com/tc39/proposal-decimal)).
3. **Every comparable open-source planner I read uses doubles.** These are RetireePlan (TypeScript, Canadian), cFIREsim, Open Social Security, CREEi's CPR model, and PolicyEngine Canada with OpenFisca, both of which store amounts as 32-bit floats. FI Calc's source is not public, and its served bundles contain no decimal library. One Canadian retirement library, `forecaster`, started on `Decimal` and a `Money` type and removed both in 2021. Its author wrote that "native floating-point precision should generally be sufficient for this application". Decimal libraries do appear in tools that hold real transactions, such as Ghostfolio (big.js).
4. **Over 60 years, double error is a ten-millionth of a dollar against assumption error of hundreds of thousands (computed here).** An invented 60-year projection ended at $1,255,470.000424 in doubles and in 60-digit decimal alike: a difference of $0.00000007, or a relative error of 5 × 10⁻¹⁴. Across 2,000 random 60-year return paths the worst relative error was 5 × 10⁻¹³. Raising the investment return by 0.1 percentage point moved the same result by $497,366.
5. **Doubles cause trouble in four specific places, and each has a cheap remedy.**
   - **Equality at a threshold.** `19000.10 + 38000.20` is `57000.299999999996`, so it is neither equal to nor above `57000.30`.
   - **Rounding ties.** `Math.round(x * 100) / 100` sends 5.9% of ties like $1.005 the wrong way (computed here), and `(1.005).toFixed(2)` gives `'1.00'`.
   - **Solver tolerances.** A bisection tolerance finer than the spacing of doubles never terminates. Near $1,000,000 that spacing is $0.00000000012.
   - **Cross-browser `**` and `Math.pow`.** The language spec only requires them to be "implementation-approximated", while `+ − × ÷` are exactly specified ([ECMA-262, Number::exponentiate](https://tc39.es/ecma262/#sec-numeric-types-number-exponentiate)).
6. **Only a few rules require rounding, and the important ones are about rule data, not balances.**
   - Indexed federal and BC tax amounts round to the nearest dollar ([ITA s.117.1(3)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/FullText.html); BC ITA s.4.52(5)).
   - CPP benefits round to the cent when indexed each year (CPP Regulations s.62), and OAS when indexed each quarter (OAS Regulations s.8).
   - The YMPE, YAMPE and Year's Basic Exemption round down to $100 (CPP Act ss.18, 18.1, 20).
   - OAS residence years round down to whole years (OAS Act s.3).
   - The OAS recovery tax, the RRIF minimum and the bracket arithmetic have no rounding rule.
   - CRA's electronic-filing specification takes income and credit lines in whole dollars and tax lines in dollars and cents ([RC4018, Appendix G1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4018/chapter-1.html)).
   - No law sets how a mortgage payment is rounded; lenders round it to the cent.
7. **Exact alternatives are 45 times (`BigInt`) to more than 500 times (decimal libraries) slower in a solver loop, and the libraries add 2 to 13 KB (computed here).** One solve, 30 bisection steps of a 60-year toy projection, took 0.015 ms with doubles. It took 0.67 ms with `BigInt` cents, about 8.5 to 48 ms with big.js depending on rounding, about 14 ms with decimal.js or bignumber.js, and 24 ms with Dinero.js. The libraries add 1.9 KB (Dinero.js) to 12.9 KB (decimal.js) minified and gzipped.
8. **The exact options break the half-yearly mortgage rate.** That rate needs a fractional power, (1 + j/2)^(1/6). big.js and bignumber.js accept only integer exponents, and `BigInt`, Dinero.js and the Decimal proposal have no fractional power at all (tested here; [proposal README](https://github.com/tc39/proposal-decimal)). Code written on them falls back to `Math.pow` and doubles for that step, as Ghostfolio's big.js FIRE calculator already does with `Math.log10`.
9. **Display, charts and validation work best with `number`.** `Intl.NumberFormat.format` accepts a number, a `BigInt` or a decimal string, and it formats strings exactly ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/format)). The string form and the `roundingMode` option became Baseline Widely available on 2026-02-01 (web-features 3.46.0). MUI X Charts 9.17.0 types a series as `readonly (number | null)[]`, and Zod 4's `z.number()` accepts "any finite number", so `number` passes from storage through validation to the chart with no conversion. Every other representation needs a conversion at each of those boundaries, and `JSON.stringify` throws on a `BigInt` ([MDN, BigInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt#use_within_json)).

## Comparison

Measured figures are **computed here**: one solve is 30 bisection steps of a 60-year projection with growth, indexing, a two-bracket tax with a credit, a RRIF-style minimum and an OAS-style recovery tax. Sizes are esbuild 0.28.2 bundles of each library's typical calls, minified and gzipped. All the measured options found the same answer to the cent ($44,412.83 of first-year spending), except big.js rounded each step, which came out one cent higher.

| Representation | Exact for decimal amounts? | One solve (ratio) | Added to bundle | Fractional power (mortgage rate) | How it reads in review | Charts and `Intl` | Status, 2026-11-12 |
|---|---|---|---|---|---|---|---|
| `number`, in dollars | No; about 16 significant digits | 0.015 ms (1×) | 0 | `**`, `Math.pow` | Plain operators | Used directly | Built in |
| `number`, holding whole cents | Sums exact to 2⁵³ cents; each product with a rate is a double that must be rounded | Not measured; close to 1×, plus a rounding call per product | 0 | `Math.pow`, then round | A `Math.round` on every product; ×100 and ÷100 at the edges | Divide by 100 first | Built in; the Dinero.js model |
| `BigInt` cents | Yes for integers; rates must be scaled integers; `/` truncates | 0.67 ms (45×) | 0 | None | A helper for every rate product; `n` literals; no `Math`; cannot mix with `number` | `Number()` for charts; `Intl` formats it; `JSON.stringify` throws | Baseline Widely available since 2023-03-16 |
| decimal.js 10.6.0 | Yes, to 20 significant digits by default | 14.4 ms (about 950×) | 12.9 KB | Yes (`pow`, `exp`, `ln`) | Method chains; nesting replaces precedence | `.toNumber()` at the boundary | Last release 2025-07; no dependencies |
| big.js 7.0.1 | Yes; `times` is exact, so digits grow unless rounded | 48 ms unrounded (363 digits after 60 years); 8.5 ms rounded each step (about 570×) | 3.0 KB | No (integer exponents only) | As decimal.js, plus `.round(2)` after each product | `.toNumber()` | Last release 2025-06 |
| bignumber.js 11.1.5 | Yes; `times` is exact, so digits grow unless rounded; division to 20 places | 13 to 14 ms unrounded (354 decimal places after 60 years); 16.9 ms rounded each step (about 900 to 1,100×) | 8.7 KB | No (integer exponents only) | As big.js, with `.dp(2)` | `.toNumber()` | Last release 2026-07 |
| Dinero.js 2.0.2 | Integer minor units; rates as `{ amount, scale }` | 23.8 ms (about 1,600×) | 1.9 KB for the functions used | No | `add(subtract(…))`; rescaling after each product | `toDecimal()` gives a string | v2 stable since 2026-03-02, after alphas from 2021-07 |
| TC39 `Decimal` | Yes (Decimal128, 34 digits) | n/a | n/a | No exponentiation in the proposal | `.add()`, `.multiply()` | Planned `toLocaleString` | Stage 1; in no browser |

## Recommendation

**Use plain `number`, in dollars, for every amount in the engine.** Round only where a named rule requires it, through one small module. In tests, compare amounts with tolerances chosen per kind of check.

### Why

- **The error is irrelevant to the question the engine answers.** The engine estimates decades ahead from assumed returns and inflation. Double error over 60 years is about 10⁻¹³ of the amount (finding 4), roughly a millionth of a cent on a million dollars. A 0.1-point change in one assumption moves results by a third or more.
- **It reads best in review.** `balance * (1 + investmentReturn)` reads like the formula in a CRA guide or a Service Canada page. With a library, every line becomes method chains or nested calls, and a reviewer has to check precedence by hand. That costs more than the problem it solves.
- **It is the only option that covers the whole engine.** The half-yearly mortgage rate needs a fractional power, and decimal libraries other than decimal.js cannot take one. MUI X Charts and Zod's `z.number()` take numbers anyway. Doubles avoid a second number type that has to be converted at each boundary.
- **It is the cheapest.** It needs no dependency and no supply-chain review. It is roughly 600 to 1,600 times faster in the solver loop than the decimal libraries used correctly, which leaves room for nested searches such as the earliest retirement date or a later Monte Carlo mode.
- **It matches the comparable tools.** The planners and tax-benefit models I read use doubles or even single-precision floats (finding 3). The one Canadian project that tried `Decimal` throughout went back to floats and said why.

Integer cents buy nothing here: every rate product is still a double that has to be rounded, and no money changes hands that would need exact sums. `BigInt` adds friction everywhere for exactness the engine does not need. Revisit this only if the planner ever has to reproduce a statement or ledger to the cent, such as a lender's schedule or a filed return. Even then, apply a decimal type to that one module rather than to the whole engine.

### Rounding discipline

1. **Store unrounded values everywhere.** Balances, growth, withdrawals, yearly tax, the OAS recovery tax, RRIF minimums and mortgage interest all stay unrounded, because no rule tells the engine to round them. Rounding each year's balance to the cent changed the invented 60-year result by $2.19 (computed here). That is harmless, but it is noise added for nothing.
2. **Round where a rule says so, in the same order the rule does, with half-up ties.** The rules the engine will meet are listed under [Rules that require rounding](#rules-that-require-rounding). The big one is indexing: when the engine projects a future year's brackets, credit amounts and thresholds, it rounds each indexed amount to the dollar, as ITA s.117.1(3) and BC ITA s.4.52(5) require. The YMPE and YAMPE round down to $100. CPP and OAS amounts round to the cent when indexed. These steps live in the code that builds each year's rule data, not in the yearly loop.
3. **Use one helper module that gets ties right.** It needs no other rounding code. The sketch below was checked against exact decimal half-up on 7.7 million ties and near-ties up to $1,000,000, with no mismatch (computed here):

   ```ts
   // Statutes round "to the nearest ... or, where equidistant, to the higher". The nudge stops binary
   // near-ties such as 1.005 (stored as 1.00499999999999989...) from rounding down. Amounts are non-negative.
   const nudge = (x: number) => x + Math.abs(x) * Number.EPSILON;
   export const roundToDollar = (x: number) => Math.round(nudge(x));
   export const roundToCent = (x: number) => Math.round(nudge(x * 100)) / 100;
   export const roundDownToHundred = (x: number) => Math.floor(x / 100) * 100;
   ```

4. **Compare continuous rules directly; round the input of a step rule first.** Federal and BC tax, credit phase-outs and the OAS recovery tax are continuous in income, so a 10⁻¹² error at a bracket edge costs about 10⁻¹³ dollars. Some rules jump at a boundary, such as an eligibility cliff or an income test in steps (the GIS uses multiples of $2 and $4). For those, apply the rule's own rounding to the input before comparing. Never use `===` on a computed amount.
5. **Give solvers a tolerance in the unit of the answer, and cap their iterations.** For sustainable spending, stop when the interval is under $1 (21 steps over $0 to $2,000,000). For a required return, stop at 0.0001. Always cap the step count. Return the side of the interval that satisfies the condition (the spending that lasts), so the answer is never a hair over.
6. **Keep `NaN` and `Infinity` out.** These are the double failure modes that actually corrupt a projection: one division by zero spreads through every later year. Validate stored amounts with Zod's `z.number()`, which rejects both. Guard each division by a quantity that can reach zero, such as a balance or an annuity factor.
7. **Round for display only at the edge, and after converting to today's dollars.** Use `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })`. Charts take the unrounded numbers.

### Comparing amounts in tests

Each test should pick the tolerance that matches what it checks, and say so in its name or a comment.

| What the test checks | Comparison | Why |
|---|---|---|
| An amount after a statutory rounding to the dollar or $100 (indexed bracket, YMPE) | `toBe` (exact) | Integers below 2⁵³ are exact in doubles |
| One rule against an official or hand-worked figure, where the engine does the same rounding (FCAC mortgage payment $1,343.90; a CRA bracket calculation) | `toBeCloseTo(expected, 2)`, which passes when within $0.005 ([Vitest](https://vitest.dev/api/expect.html#tobecloseto)) | Any larger gap is a real difference |
| One rule against an official figure that goes through steps the engine skips (Service Canada works in months and rounds in between) | Absolute tolerance of $0.01 to $1, with the reason in the test | The engine is yearly by design. The CPP research branch already computes $1,507.64 against a published $1,507.65 |
| A whole projection against a saved or independent result (golden test) | Relative tolerance of 10⁻⁹, with a floor of $0.005 | Covers reordered arithmetic and cross-engine `Math.pow` differences (about 10⁻¹³) and still catches a $0.001 change on $1,000,000 |
| Invariants, for example opening balance + flows + growth = closing balance | The same relative 10⁻⁹ | The same reasoning |
| Every amount in a projection is finite | `Number.isFinite` on each output | Catches a `NaN` or `Infinity` from a division by zero at its source; a tolerance check fails on it too, but with a less useful message |
| A solver result | Its defining property: the answer lasts and the answer + $1 does not | Ties the test to the definition rather than to a number |
| Objects and arrays of amounts | `expect.closeTo(value, 2)` inside `toEqual` | `toEqual` alone compares exactly |

A single shared helper keeps the relative form readable:

```ts
export function expectDollars(actual: number, expected: number, { rel = 1e-9, abs = 0.005 } = {}) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.max(abs, rel * Math.abs(expected)));
}
```

## What the guidance says

### MDN and the language specification

MDN describes `number` as a "double-precision 64-bit binary format IEEE 754 value" with "about 15 to 17 significant decimal digits", and integers exact only up to 2⁵³ − 1 ([MDN, Number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number#number_encoding)). It gives no rule against using doubles for money. On equality it says "floating point numbers should never be compared with `===`" and that `Number.EPSILON` is the wrong tolerance for larger magnitudes. It closes: "Use a threshold that is appropriate for the magnitude and accuracy of the numbers you are comparing." ([MDN, Number.EPSILON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON#testing_equality)). Its `toFixed` page shows `(2.55).toFixed(1)` giving `'2.5'` because "the closest representable float is lower" ([MDN, toFixed](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed)).

ECMA-262 specifies `+`, `−`, `×` and `÷` on numbers exactly, per IEEE 754-2019. So a compounding loop written with multiplication gives bit-identical results in every browser. Exponentiation is looser: `Number::exponentiate` returns "an implementation-approximated Number value", and `Math.pow` shares that definition ([ECMA-262](https://tc39.es/ecma262/#sec-numeric-types-number-exponentiate)). So `(1 + r) ** n` can differ in the last bit between Chrome, Firefox and Safari. That matters only to a test that demands exact equality.

### Language documentation and standards bodies

- Python's tutorial puts float error at "no more than 1 part in 2\*\*53 per operation", "more than adequate for most tasks". It adds that "for most casual use … you'll see the result you expect in the end if you simply round the display of your final results". It suggests the `decimal` module "for use cases which require exact decimal representation" ([Python 3 tutorial, ch. 15](https://docs.python.org/3/tutorial/floatingpoint.html)). The module's own page says decimal "is preferred in accounting applications which have strict equality invariants" ([decimal](https://docs.python.org/3/library/decimal.html)).
- IBM's Decimal Arithmetic FAQ is the classic case against binary floats for commerce. It says "binary floating-point cannot be used for financial calculations" because "there are legal and other requirements" on rounding. Its example is a 5% tax on $0.70 that rounds to $0.73 instead of $0.74 ([speleotrove.com, FAQ part 1](https://speleotrove.com/decimal/decifaq1.html)). The requirement it describes is a billed amount that must match a legal rounding rule, which is a ledger requirement.
- Microsoft says Excel "was designed around the IEEE 754 specification" and stores numbers in double precision with "15 digits of precision". It recommends `ROUND` where a comparison must be exact ([Microsoft Learn](https://learn.microsoft.com/en-us/troubleshoot/microsoft-365-apps/excel/floating-point-arithmetic-inaccurate-result), dated 2026-03-30).

### The TC39 Decimal proposal

The proposal README gives its own status as "Stage 1 of the TC39 process", with a draft specification ([tc39/proposal-decimal](https://github.com/tc39/proposal-decimal); last commit 2026-06-30). Its motivation is money. It says Numbers are "sometimes used, leading to real, end-user-visible rounding errors". It argues integer cents run into "a persistent mismatch between the way humans think about money and the way it's manipulated in the program". It also points out that currencies differ in decimal places and that fractional cents are sometimes needed.

Its design is IEEE 754 Decimal128: 34 significant digits, objects rather than a primitive, no operator overloading and no literals. Its operations are add, subtract, multiply, divide, remainder, absolute value, negation, rounding and comparison. Square roots, exponentiation and logarithms are explicitly deferred: "one can use the various functions in JavaScript's `Math` standard library". Mixing `Decimal` with `number` would throw a `TypeError`, as mixing with `BigInt` does.

History, from the TC39 proposals list ([stage-1-proposals.md](https://github.com/tc39/proposals/blob/HEAD/stage-1-proposals.md)) and the meeting notes:

| Date | Event |
|---|---|
| 2017-11 | Presented for Stage 0 |
| 2020-02 | "BigDecimal for Stage 1": reached Stage 1 |
| 2024-04, 2024-06, 2024-07 | "Decimal for stage 2": not advanced |
| 2025-02 to 2025-05 | Presented with Measure (now the separate Amount proposal) as "a unified vision for Measure and Decimal" |
| 2026-02 | `Decimal.Amount` removed from the proposal to "refocus on exact arithmetic" (repo commit) |
| 2026-07-22 | Stage 1 update. Concluded: "major concerns with the current Object API and not being primitive" and "major concerns from browsers to introduce the proposal as a Primitive" ([notes](https://github.com/tc39/notes/blob/HEAD/meetings/2026-07/july-22.md#decimal-stage-1-update)) |

The README names one npm package that implements its Decimal128 variant, `decimal128`, and asks for volunteers to write a polyfill. `decimal128` was last published on 2024-12-03 (version 22.0.0, depending on `jsbi`). Even if Decimal reached Stage 3 in 2027, browsers would need about 30 months more to make it Baseline Widely available, the target set in #13. It cannot inform v1.

The **Amount** proposal is listed at Stage 2 ([tc39/proposals](https://github.com/tc39/proposals#stage-2)). Amount "wraps a numeric value with its measurement context (significant or fraction digits), as well as, optionally, a unit (including a currency)" and "deliberately does *not* perform arithmetic". It is about formatting and carries no weight for the engine.

### Library documentation

- **Dinero.js** stores "the smallest subdivision of the currency, as an integer" and "throws whenever you try to pass a float or any non-integer value" ([Amount](https://dinerojs.com/core-concepts/amount)). With its default `number` calculator, amounts are bounded by `Number.MAX_SAFE_INTEGER`, and it recommends its `bigint` build "when you need to use numbers that exceed the `number` limitations" ([Precision and large numbers](https://dinerojs.com/guides/precision-and-large-numbers)). Version 2.0.0, a rewrite as standalone tree-shakeable functions, went stable on 2026-03-02 after `2.0.0-alpha.17` ([release](https://github.com/dinerojs/dinero.js/releases/tag/v2.0.0)).
- **big.js**: "The arithmetic methods always return the exact result except `div`, `sqrt` and `pow`" ([README](https://github.com/MikeMcl/big.js#readme)). In a compounding loop each multiplication lengthens the number, so code must call `.round()` itself. Its defaults are 20 decimal places for division, rounding half-up.
- **decimal.js** rounds every result to a configurable precision, by default 20 significant digits, half-up. **bignumber.js** behaves like big.js: its 20-decimal-place default applies to division, while `times` stayed exact and reached 354 decimal places after 60 years of compounding (defaults read at runtime; digit counts computed here).
- **Recharts** 3.10.1 depends on `decimal.js-light` for its axis ticks (`npm view recharts dependencies`). That explains much of that package's download count and does not affect the engine.

## What comparable tools use

Each row was read at the commit shown. "Doubles" means plain `number` in JavaScript or TypeScript, or `float` in Python.

| Tool | Kind | Representation | Rounding | Tests | Source |
|---|---|---|---|---|---|
| RetireePlan | Canadian household planner, TypeScript | Doubles | `Math.round(n * 100) / 100` on outputs such as tax, OAS clawback and RRIF minimum | `toBeCloseTo(x, 2)` | [`packages/finance-engine`](https://github.com/JoeRegnier/retiree-plan/tree/e1fd5837e2744e4bcb3efb55bddfb4e34ba8bb14/packages/finance-engine) @ `e1fd583` (2026-10-24) |
| cFIREsim (open version) | Historical backtest, JavaScript | Doubles | `+parseFloat(num).toFixed(2)` on every yearly value; bisection for maximum spending stops at a $0.50 window | none | [`js/cFIREsimOpen.js`](https://github.com/boknows/cFIREsim-open/blob/c7c4ba441830c1da457b663d2e602567306e8459/js/cFIREsimOpen.js) @ `c7c4ba4` (2020-12-22) |
| Open Social Security | US claiming optimiser, TypeScript | Doubles | None in benefit calculation; `Math.round` for display | `toBeCloseTo(x, 0)` (within $0.50) in most cases | [`src/app/benefit.service.ts`](https://github.com/MikePiper/open-social-security/blob/61a97d45f8fa9876ff556de888c02ece027d6923/src/app/benefit.service.ts) @ `61a97d4` (2026-10-20) |
| forecaster | Canadian retirement forecasting library, Python | Doubles by default; `Decimal` optional through a `high_precision` argument | n/a | fuzzy comparisons | [PR #78](https://github.com/ChrisCScott/forecaster/pull/78) (merged 2021-11-17) |
| CPR (CREEi) | Canadian retirement income simulator, Python | Doubles (`self.balance *= 1 + self.rate(...)`) | n/a | n/a | [`CPR/assets.py`](https://github.com/rsi-models/CPR/blob/HEAD/CPR/assets.py) |
| PolicyEngine Canada | Canadian tax-benefit model, Python | NumPy `float32` for every `float` variable, set in `policyengine-core` | Per rule | YAML tests; where a margin is set, mostly $0.01 to $2 | [`variables/config.py`](https://github.com/PolicyEngine/policyengine-core/blob/7c84d941be767309e1c24381a67635b8b8bf458d/policyengine_core/variables/config.py) @ `7c84d94`; [policyengine-canada](https://github.com/PolicyEngine/policyengine-canada/tree/accc13c7313e098669399d988ea7645ebaa99b9f) @ `accc13c` |
| OpenFisca | Tax-benefit modelling framework, Python | NumPy `float32` for `float` | Per rule | `assert_near` with absolute or relative margins | [`variables/config.py`](https://github.com/openfisca/openfisca-core/blob/db0484b54871b0a73e673478b3153841dba908e9/openfisca_core/variables/config.py) @ `db0484b` |
| FI Calc | Historical backtest, web | Not public | n/a | n/a | No public repository found; the 33 JavaScript files linked from `ficalc.app` on 2026-11-12 contain no decimal.js, big.js, bignumber.js or Dinero.js code (inferred: doubles) |
| Ghostfolio | Portfolio tracker of real transactions, TypeScript | big.js 7.0.1 throughout, including its FIRE calculator | Library | n/a | [`fire-calculator.service.ts`](https://github.com/ghostfolio/ghostfolio/blob/HEAD/libs/ui/src/lib/fire-calculator/fire-calculator.service.ts) |

The `forecaster` history is the closest precedent. Issue #56 (2019) proposed to "limit dependence on Decimal and Money". The `Money` subclass needed overridden comparison operators to compare against a plain `0`, and every class needed a "zero of the right type". The commit "Removing Decimal and Money dependencies" noted the follow-up "Will also need to implement fuzzy comparisons in tests". The merged PR made high precision optional and judged that it "works, has simplified testing considerably, and recognizes that native floating-point precision should generally be sufficient for this application". It also conceded that passing `high_precision` "clutters up the code by requiring that `high_precision` be passed around just about everywhere" ([PR #78](https://github.com/ChrisCScott/forecaster/pull/78), [issue #56](https://github.com/ChrisCScott/forecaster/issues/56), [issue #77](https://github.com/ChrisCScott/forecaster/issues/77)).

Ghostfolio shows the opposite pressure. Its FIRE calculator computes compound interest in big.js, then calls `.toNumber()` and `Math.log10` for the time-to-target formula, because big.js has no logarithm.

## Where doubles actually bite

### Accumulated error over decades

Each double operation is correctly rounded, with a relative error of at most 2⁻⁵³, about 1.1 × 10⁻¹⁶. A year of the engine performs a few dozen operations, so 60 years performs a few thousand. Even if every error went the same way, the bound would be about 10⁻¹³. In practice errors partly cancel.

**Computed here:** start at $250,000, add $20,000 a year growing 3% for 25 years, then withdraw $60,000 a year growing 2.1% for 35 years, with a 5.4% investment return:

| Measure | Value |
|---|---|
| Final balance in future dollars, doubles | $1,255,470.000424 |
| Same, decimal.js at 60 significant digits | $1,255,470.000424 |
| Difference | $0.0000000686 (relative 5.5 × 10⁻¹⁴) |
| Worst relative difference over 2,000 random 60-year paths (returns −30% to +40%, $40,000 a year withdrawn from $1,000,000) | 5.3 × 10⁻¹³ |
| Effect of rounding the balance to the cent every step | $2.19 |
| Effect of +0.1 point of investment return | $497,366 |
| Effect of +0.1 point of inflation, in today's dollars | −$163,867 |

Relative error grows when a balance nears zero, because subtracting two nearly equal numbers keeps their absolute error but not their size. Even then the absolute error stays far below a cent. That matters for the question "does the money last?", which is decided near zero.

### Equality comparisons and bracket thresholds

Doubles cannot hold most two-decimal amounts exactly. **Computed here:** `19000.10 + 38000.20` gives `57000.299999999996`, so `income >= 57000.30` is `false` although the decimal sum equals the threshold.

- **For tax brackets this is harmless.** Tax is continuous at a bracket edge: the marginal rate changes, the tax does not jump. Being 7 × 10⁻¹² on the wrong side of a 6-point rate step changes tax by 4 × 10⁻¹³ dollars. The same holds for the OAS recovery tax (15% of the excess, capped at the OAS received, [ITA s.180.2(2)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/FullText.html)), the age-amount phase-out and the BC tax reduction phase-out.
- **For step rules and cliffs it is not.** If a benefit drops to zero above a line, or a table is read in steps, a 10⁻¹² error can flip the whole amount. The law usually rounds the input first, for example GIS income "rounded … to the next lower multiple of four dollars" ([OAS Act s.12](https://laws-lois.justice.gc.ca/eng/acts/O-9/FullText.html)). Applying that rounding removes the problem.
- **For tests it bites every time.** `expect(0.1 + 0.2).toBe(0.3)` fails, which is the first example in Vitest's own `toBeCloseTo` documentation ([Vitest](https://vitest.dev/api/expect.html#tobecloseto)).

### Rounding ties

`Math.round(x * 100) / 100` is the common way to round to the cent, and it goes wrong on ties. 1.005 is stored as 1.00499999999999989…, so `Math.round(1.005 * 100) / 100` is `1`, and `(1.005).toFixed(2)` is `'1.00'`. **Computed here:** of 1,428,572 ties of the form $x.xx5 up to $100,000, the naive formula rounded 83,889 down (5.9%). The `nudge` helper in the recommendation rounded all of them correctly, and also every near-tie ending in 4999.

This matters only when the engine must reproduce a published figure to the cent. When Node 24 formatted the number 1.005 as currency, `Intl.NumberFormat` printed `$1.01`. Do not rely on that for computation: round explicitly where a rule requires it.

### Solver termination

Bisection on doubles needs a stopping rule that can be met. **Computed here:**

- A tolerance of $10⁻¹² never terminates near $1,234,567: the interval stalls at $2.3 × 10⁻¹⁰, the gap between adjacent doubles at that size. The gap doubles at each power of two: it is $1.16 × 10⁻¹⁰ just under $1,000,000 and $1.86 × 10⁻⁹ near $10,000,000. The loop ran to the 5,000-step cap.
- A tolerance of $0.01 over $0 to $2,000,000 needs 28 steps; $1 needs 21.
- cFIREsim's maximum-spending search uses a $0.50 window ([source](https://github.com/boknows/cFIREsim-open/blob/c7c4ba441830c1da457b663d2e602567306e8459/js/cFIREsimOpen.js)).

Rounding inside the model, as cFIREsim does each year, makes "does it last?" a step function of spending. Bisection still converges on a monotone step function, but only to the width of the step. A more serious risk is a rule that makes the outcome non-monotone in spending, such as a clawback cliff. That risk is the same in every representation.

### Rules that require rounding

| Rule | What the law says | Source | Engine action |
|---|---|---|---|
| Federal indexed amounts: brackets, credit amounts, OAS recovery threshold | The 12-month average CPI is rounded "to the nearest one-thousandth" (s.117.1(4)(c)). An indexed amount "shall be rounded to the nearest multiple of one dollar or, where it is equidistant from two such consecutive multiples, to the higher thereof" (s.117.1(3)) | [Income Tax Act s.117.1](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/FullText.html) | `roundToDollar` when building each future year's rule data |
| BC indexed amounts | The inflation ratio, "A/B − 1", is rounded "to the nearest one-thousandth" (s.4.52(2)(b)(ii)). Amounts "must be rounded to the nearest multiple of one dollar", ties to the higher (s.4.52(5)) | [BC Income Tax Act s.4.52](https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01) | The same. The 2027–2030 freeze is covered on the `research/bc-tax-rules` branch |
| CPP benefits, annual indexation | The indexed amount "shall be adjusted to the nearest cent", third digit 5 or more rounds up. The ratio is expressed to three decimals | [CPP Regulations s.62](https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._385/FullText.html) | `roundToCent` when indexing a benefit, if a test needs a published figure |
| OAS, quarterly indexation | "a rounding off to the nearest cent" of the indexed amount. The ratio is rounded to three decimals | [OAS Regulations s.8](https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._1246/FullText.html) | The engine is yearly, so this applies only when checking published quarterly amounts |
| OAS partial pension | Residence "rounded to the lower multiple of a year". The resulting amount is rounded to the cent | [OAS Act s.3(3)–(4)](https://laws-lois.justice.gc.ca/eng/acts/O-9/FullText.html); OAS Regulations s.7 | Whole years with `Math.floor` (an input, not money) |
| YMPE, YAMPE, Year's Basic Exemption | "the next multiple of $100 below"; the YBE is "the highest multiple of $100 that is less than or equal to 10%" of the YMPE (frozen at $3,500 since 1998) | [CPP Act ss.18(2), 18.1(2), 20](https://laws-lois.justice.gc.ca/eng/acts/C-8/FullText.html) | `roundDownToHundred` when projecting the YMPE and YAMPE |
| GIS income test | Income rounded to the next lower multiple of $2 or $4, depending on the formula | [OAS Act s.12](https://laws-lois.justice.gc.ca/eng/acts/O-9/FullText.html) | Only if the GIS is ever modelled |
| T1 return amounts | Income and credit-amount lines are transmitted in whole dollars (`$`), for example lines 11600, 30000, 30100, 31400. Tax lines are in dollars and cents (`$/¢`), for example 23500 (the OAS recovery tax), 42800 and 43500 | [CRA RC4018 for 2025, Appendix G1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4018/chapter-1.html) (modified 2025-05-30) | None in the engine; compare to CRA examples within $1 |
| OAS recovery tax | 15% of adjusted income over the threshold, capped at OAS received; no rounding rule | [ITA s.180.2(2)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/FullText.html) | None |
| RRIF minimum | Fair market value at the start of the year × a prescribed factor: 1/(90 − age) under 71, otherwise a table with four decimals (0.0528 at 71); no rounding rule | [ITA s.146.3(1)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/FullText.html), [Income Tax Regulations s.7308(4)](https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._945/FullText.html) | None |
| Mortgage payment | The contract must state the rate "calculated yearly or half-yearly, not in advance". No law sets payment rounding | [Interest Act s.6](https://laws-lois.justice.gc.ca/eng/acts/I-15/FullText.html) | Closed form, unrounded. FCAC's example ($300,000, 2.50%, 25 years) is $1,343.90; doubles give $1,343.8986884816 ([FCAC](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/interest-on-mortgages.html); computed here) |

The `research/mortgage-and-home` branch notes that lenders round the payment to the cent and absorb the difference in the final payment. That primer cites no rule for it, and I found none.

## What each alternative costs

### One compounding year, side by side

Each sketch adds the contributions, takes off the withdrawals, earns the investment return on the result and indexes spending by inflation. Names follow `GLOSSARY.md`.

`number` in dollars:

```ts
balance = (balance + contributions - withdrawals) * (1 + investmentReturn);
spending = spending * (1 + inflation);
```

`number` holding whole cents:

```ts
balanceCents = Math.round((balanceCents + contributionsCents - withdrawalsCents) * (1 + investmentReturn));
spendingCents = Math.round(spendingCents * (1 + inflation));
```

`BigInt` cents (rates as parts per billion; this helper is correct only for non-negative amounts):

```ts
const PPB = 1_000_000_000n;
const applyRate = (cents: bigint, ppb: bigint) => (cents * ppb + PPB / 2n) / PPB;
balanceCents = applyRate(balanceCents + contributionsCents - withdrawalsCents, PPB + returnPpb);
spendingCents = applyRate(spendingCents, PPB + inflationPpb);
```

decimal.js:

```ts
balance = balance.plus(contributions).minus(withdrawals).times(investmentReturn.plus(1));
spending = spending.times(inflation.plus(1));
```

big.js (the `.round(2)` calls are required, or each value grows by several digits a year; bignumber.js is the same with `.dp(2)`):

```ts
balance = balance.plus(contributions).minus(withdrawals).times(investmentReturn.plus(1)).round(2);
spending = spending.times(inflation.plus(1)).round(2);
```

Dinero.js v2 (5.40% written as `{ amount: 10540, scale: 4 }` for the factor 1.0540):

```ts
const growthFactor = { amount: 10540, scale: 4 };
balance = transformScale(multiply(subtract(add(balance, contributions), withdrawals), growthFactor), 2, halfEven);
spending = transformScale(multiply(spending, { amount: 10210, scale: 4 }), 2, halfEven);
```

TC39 `Decimal` (draft API; method names may change, and it does not run anywhere today):

```ts
balance = balance.add(contributions).subtract(withdrawals).multiply(investmentReturn.add(new Decimal(1)));
spending = spending.multiply(inflation.add(new Decimal(1)));
```

A real year has twenty or more such lines: per-person tax with brackets and credits, CPP, OAS and its recovery tax, RRIF minimums and mortgage interest. A reviewer reads every one. Only the first sketch matches how the rules are written in the CRA and Service Canada sources.

### Performance in a solver loop

The toy year in the benchmark has one RRIF-style minimum, a two-bracket tax with a credit, an OAS-style recovery tax and five indexed amounts. One solve is 30 bisection steps of 60 years, so 1,800 projection years. **Computed here**, as the mean of repeated solves after warm-up, on two runs:

| Representation | ms per solve | Relative |
|---|---|---|
| `number` | 0.014 to 0.016 | 1× |
| `BigInt` cents | 0.66 to 0.68 | about 45× |
| bignumber.js, exact products | 13.1 to 14.2 | about 900× |
| bignumber.js, rounded to the cent after each product | 16.9 | about 1,100× |
| decimal.js | 14.4 | about 950× |
| big.js, rounded to the cent after each product | 8.5 | about 570× |
| big.js, exact products | 48.1 to 48.2 | about 3,200× |
| Dinero.js 2.0.2 (`number` calculator) | 23.8 to 23.9 | about 1,600× |

The real engine's year will cost several times the toy's. The planner also nests solves: the earliest retirement date runs a sustainable-spending style search at each candidate date, and a later Monte Carlo or historical mode would repeat everything per path. At about 1,000× the cost, a search that takes 20 ms with doubles takes 20 s with a decimal library. Bisection could still run in a Web Worker, but that adds design cost for no gain in the answer.

### Dependency weight

**Computed here** with esbuild 0.28.2 (`--bundle --minify`, then `gzip -9`) on an entry that constructs a value, multiplies, rounds and converts. Package metadata is from the npm registry on 2026-11-12.

| Package | Version (published) | Min | Min + gzip | Runtime dependencies | Unpacked | Weekly downloads (2026-11-05 to 11-11) |
|---|---|---|---|---|---|---|
| decimal.js | 10.6.0 (2025-07) | 32.4 KB | 12.9 KB | 0 | 284 KB | 137 million |
| decimal.js-light | 2.5.1 (2022-06) | 13.8 KB | 6.0 KB | 0 | 218 KB | 62 million |
| bignumber.js | 11.1.5 (2026-07) | 20.2 KB | 8.7 KB | 0 | 500 KB | 87 million |
| big.js | 7.0.1 (2025-06) | 6.9 KB | 3.0 KB | 0 | 59 KB | 41 million |
| dinero.js | 2.0.2 (2026-03-13) | 4.7 KB | 1.9 KB | 0 | 858 KB | 0.9 million |
| currency.js | 2.0.4 (2025-08) | 2.9 KB | 1.4 KB | 0 | 36 KB | 0.9 million |
| decimal128 | 22.0.0 (2024-12) | not measured | not measured | 1 (`jsbi`) | 388 KB | 23 |

The download counts probably reflect transitive use, such as Recharts pulling in `decimal.js-light`. They say nothing about fitness. All the libraries are MIT-licensed except `decimal128` (ISC). currency.js, which rounds to cents internally but computes in doubles, solves a checkout problem rather than a projection one, so it is not in the comparison.

### Charts, validation and `Intl.NumberFormat`

The UI uses MUI (Material UI 9) and validates the stored household profile with Zod 4. Both were decided after this research began, so the details below were added on 2026-11-12.

- **MUI X Charts** 9.17.0, the chart package in the MUI family, types line series data as `readonly (number | null)[]` (`models/seriesType/line.d.ts` in the published package) and labels values through a `valueFormatter` that returns a string. An `Intl.NumberFormat` instance plugs straight into it. This primer does not settle whether MUI X Charts is the chart choice.
- **Zod 4**'s `z.number()` "allows any finite number" and rejects `Infinity` and `NaN` ([Zod API](https://zod.dev/api#numbers)). The [v4 changelog](https://zod.dev/v4/changelog) records the change: "`POSITIVE_INFINITY` and `NEGATIVE_INFINITY` are no longer considered valid values for `z.number()`". That catches the one double failure mode that silently spreads through a projection: a division by zero producing `Infinity` or `NaN` in a stored amount. `z.number().multipleOf(0.01)` is tolerant of binary representation. **Computed here** with Zod 4.6.7: it rejected none of the 1,428,572 two-decimal amounts tested up to $100,000, and it accepted `0.1 + 0.2`. A decimal library would need each amount stored as a string and a schema such as `z.string().regex(…).transform((s) => new Decimal(s))`, plus the reverse on save. `z.bigint()` exists, but `JSON` cannot carry a `BigInt`.
- **Doubles** go straight to a chart and to `Intl.NumberFormat`. Rounding for display is a formatter option (`maximumFractionDigits: 0`), and `roundingMode: 'halfExpand'` (the default) or `'halfEven'` is available. The `roundingMode`, `roundingIncrement` and `trailingZeroDisplay` options became Baseline Widely available on 2026-02-01 (web-features 3.46.0, `intl` feature, per-key status).
- **Decimal libraries** need `.toNumber()` before charting. Alternatively, `.toString()` can go to `Intl.NumberFormat.format`, which since ES2023 formats a decimal string "using the exact value that the string represents, avoiding loss of precision" ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/format)). That string form also became Baseline Widely available on 2026-02-01.
- **`BigInt` cents** format as whole numbers. Showing dollars needs a string such as `` `${cents}E-2` ``, which MDN's own example uses. Charts need `Number(cents) / 100`. `JSON.stringify` throws a `TypeError` on any `BigInt` unless a `toJSON` or replacer is added ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt#use_within_json)), which matters if a projection is ever saved or exported.
- **Dinero.js** gives `toDecimal()` (a string) or `toUnits()` (an array of major and minor units). Both need converting for a chart.

## What was not verified

- **Implementations other than V8.** The timings come from Node 24 on one machine. Ratios between representations should carry over to SpiderMonkey and JavaScriptCore, but they were not measured there, and neither was the size of `Math.pow` differences between engines.
- **What FI Calc computes with.** Its source is not public. I checked only that the bundles linked from its home page contain no decimal library; a separately loaded worker would have escaped that check.
- **PolicyEngine's default test margin.** OpenFisca's `assert_near` defaults to an exact match (margin 0) when no margin is given. I did not confirm that PolicyEngine's fork keeps that default.
- **Lender payment rounding.** No statute or regulator page was found stating that mortgage payments are rounded to the cent. That claim rests on the `research/mortgage-and-home` branch and on common practice.
- **CRA rounding of tax owing.** Beyond the electronic-filing line formats, I found no CRA rule on how tax software rounds intermediate amounts. A CRA worked example may still differ from the engine by a cent or two at each step it rounds.
- **The 2026 edition of RC4018.** The specification read is the one for the 2025 tax year (modified 2025-05-30). The 2026 edition was not checked.

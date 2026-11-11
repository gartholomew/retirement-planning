# Returns, inflation, longevity and sustainable spending

Research primer for ticket #6 on the v1 planning map (#1). Written 2026-11-11.

It answers: how do planners model investment returns, inflation and longevity, and how do they decide what spending a portfolio can sustain?

Every figure names its edition or data date. There are no tax-year figures in this primer. Dollar examples are invented and describe a fictional household. This primer lays out options and trade-offs; it chooses nothing.

## Findings

1. **Canadian guideline rates (2026 edition).** The FP Canada Standards Council and Institute of Financial Planning *Projection Assumption Guidelines* (PAG), dated April 2026 and effective 30 April 2026, give: inflation 2.1%; nominal returns before fees of 2.4% short-term, 3.2% fixed income, 6.3% Canadian equities, 6.4% U.S. equities, 6.6% international developed equities, 7.5% emerging-market equities; borrowing 4.4%; wage, YMPE and shelter growth 3.1%. They are meant for projections of 10 years or more, fees must be subtracted, and a planner may move a return rate by up to 0.5 percentage points either way and still comply. [PAG 2026]
2. **In real (after-inflation) terms the guideline rates are modest.** They work out to about 4.1% to 4.4% for developed-market equities and about 1.1% for fixed income, before fees. The PAG's own illustrative balanced portfolio earns 4.8% nominal before fees and 3.5% after a 1.3% fee, which is about 1.4% real. FIRE calculators commonly default to about 4% real (for example 7% growth less 3% inflation). [PAG 2026; WalletBurst]
3. **Inflation has one anchor.** The Bank of Canada target is 2%, the midpoint of a 1% to 3% range, renewed on 5 November 2026 to 31 December 2031. The Chief Actuary's 32nd CPP report assumes 2.0% from 2027. The PAG's 2.1% blends these with surveys and 1991 to 2025 history (2.09%). [BoC 2026; CPP32; PAG 2026]
4. **Longevity is planned to a survival probability, not to life expectancy.** The PAG recommends a projection period that the client has no more than a 25% chance of outliving. In its 2026 table, for people aged 65 today that is age 94 for a man, 96 for a woman, and 98 for the last survivor of a male/female couple; at 10% it is 98, 100 and 101. Average (cohort) life expectancy at 65 in 2025 is 21.6 years for men and 24.1 for women. A couple's horizon is longer than either member's. [PAG 2026; CPP32]
5. **The 4% rule is a 1994 U.S. backtest with a 30-year design.** Bengen found that withdrawing 4% of the starting portfolio, then the same dollar amount adjusted for inflation each year, never exhausted a 50% stock, 50% intermediate-Treasury portfolio in under 33 years for any U.S. retirement starting from 1926. It ignores fees and taxes, assumes spending never adapts, and for 50-year retirements Bengen's own "absolutely safe" figure was 3% to about 3.5%. [Bengen 1994]
6. **Later evidence mostly points lower for long or non-U.S. retirements.** Morningstar's forward-looking estimate (data to 30 September 2025) is 3.9% for 30 years at 90% success and 3.3% for 40 years. Pfau found only 4 of 17 countries, Canada among them at 4.42%, had a worst-case rate above 4% from 1900 to 2008 even with a perfect-foresight asset mix, and none did with a fixed 50/50 mix. A 2025 study of 38 developed countries puts the rate at 2.31% for a 65-year-old couple accepting a 5% chance of ruin. [Morningstar 2025; Pfau 2010; Anarkulova et al. 2025]
7. **Variable spending rules buy a higher starting rate, or no risk of depletion, by letting spending move.** Percentage-of-portfolio never runs out but passes every market move into spending. Vanguard's dynamic rule caps the yearly real change (for example +5% and -2.5%). Guyton-Klinger guardrails cut or raise spending 10% when the withdrawal rate drifts 20% from its starting value and supported 5.2% to 5.6% over 40 years in the authors' U.S. simulations. Variable percentage withdrawal (VPW) applies a percentage that rises with age. [Vanguard 2018; Guyton and Klinger 2006; finiki VPW]
8. **Four ways to model uncertainty differ mainly in the data they ship.** A single steady rate needs a handful of rates and hides sequence-of-returns risk. Fixed stress scenarios need a few hand-written adjustments and give no probabilities. Historical sequences need an annual return and inflation series per asset class (a few kilobytes). Monte Carlo needs means, standard deviations and correlations (about 30 numbers) and thousands of repeated projections. All fit comfortably in a browser: a bare 10,000-trial, 60-year simulation loop written for this primer ran in about 30 milliseconds.
9. **No clearly open-licensed, long Canadian total-return series was found.** The PAG Addendum publishes 1960 to 2025 annual returns for six asset classes plus inflation, under copyright with no reuse licence stated, and built from proprietary indices. The Jordà-Schularick-Taylor database (CC BY-NC-SA 4.0: non-commercial, share-alike) has Canadian consumer prices and interest rates from 1870 but no Canadian equity, bond or bill return series; its U.S. return series run from the 1870s to 2020. Statistics Canada data, including the CPI and life tables, is under an open licence that permits redistribution with attribution. [PAG Addendum 2026; JST; StatCan licence]
10. **FIRE vocabulary is calculator convention, not a standard.** FI number = annual spending divided by a withdrawal rate (25 times spending at 4%), counting the portfolio only. Coast FIRE number = the FI number discounted back to today at a real return. Barista FIRE = part-time income covers part of spending so a smaller portfolio suffices. Calculators differ on whether CPP and OAS reduce the target. [Every Dollar Counts; WalletBurst]

## Terms used throughout

- **Nominal return:** growth in dollars. **Real return:** growth in purchasing power, that is, after inflation. Real = (1 + nominal) / (1 + inflation) - 1. Subtracting inflation from the nominal rate is a common approximation.
- **Geometric mean:** the constant yearly rate that produces the same end value as a varying series; it is what a compounding projection needs. **Arithmetic mean:** the plain average of yearly returns; it is higher than the geometric mean whenever returns vary, and it is what a random draw needs as its centre.
- **Standard deviation (volatility):** how widely yearly returns scatter around their average.
- **Withdrawal rate:** a year's withdrawal divided by the portfolio value. **Initial withdrawal rate:** the first year's withdrawal divided by the starting portfolio.
- **Safe withdrawal rate (SWR):** the highest initial withdrawal rate that survived a stated test. **SAFEMAX:** Bengen's term for the highest rate that survived every historical start year. **Success rate:** the share of tested periods or simulated trials that ended with money left.

Glossary mapping: returns, inflation and how long each person lives are **assumptions**; spending level, retirement date, drawdown strategy and benefit timing are **levers**. A spending rule is part of how a lever (spending level) responds to an assumption (returns).

## Return and inflation assumptions

### What the Canadian guideline is

The Projection Assumption Guidelines are published jointly each year by the FP Canada Standards Council and the Institute of Financial Planning, for financial planners to use in long-term projections. The 2026 edition is dated April 2026 and takes effect 30 April 2026. [PAG 2026; IPF press release]

| Assumption (PAG 2026) | Rate | Approximate real rate at 2.1% inflation |
|---|---|---|
| Inflation | 2.1% | n/a |
| Wage, YMPE or MPE growth | 3.1% (inflation + 1%) | 1.0% |
| Shelter (home appreciation, rent growth) | 3.1% (inflation + 1%) | 1.0% |
| Short-term (for example 91-day T-bills) | 2.4% | 0.3% |
| Fixed income | 3.2% | 1.1% |
| Canadian equities | 6.3% | 4.1% |
| U.S. equities | 6.4% | 4.2% |
| International developed-market equities | 6.6% | 4.4% |
| Emerging-market equities | 7.5% | 5.3% |
| Borrowing rate | 4.4% | 2.3% |

The right-hand column is this primer's arithmetic, not a PAG figure. The return rates are stated by the PAG as "gross nominal returns (including inflation)", before fees. YMPE (year's maximum pensionable earnings) is the earnings ceiling for CPP contributions. The shelter line is new in 2026. [PAG 2026, sections 4 and 5]

Rules that come with the numbers [PAG 2026, sections 1 to 4]:

- **Horizon.** They are "appropriate for making realistic and defensible long-term (10+ years) financial projections" and "in no way represent predictions about short-term returns".
- **Fees.** "The administrative and investment management fees paid by clients both for products and advice must be subtracted to obtain the net return." The PAG says such fees typically range from 0.5% to 2.5%.
- **Tolerance.** A planner "may deviate within plus or minus 0.5% from the rate of return assumptions and continue to comply". Larger deviations need a written rationale.
- **Use as a set.** Changing one rate alone (for example raising inflation because current inflation is high) is discouraged, because it "ignores the correlation and corresponding movements" of the others. The PAG suggests presenting alternate scenarios instead.
- **Geometric means.** The rates are geometric means. Equity rates already include a 0.5 percentage point deduction, a "safety margin ... to compensate for the variability of the long-term returns".
- **Equity return split.** For taxable accounts the PAG considers it reasonable to assume 33% of equity return is dividends and the rest capital gains.
- **Sensitivity.** Planners "should also develop sensitivity analyses", which "might take the form of a Monte Carlo analysis, scenario testing using an adjusted rate of return or determining a client's minimum required rate of return".

How a portfolio rate is built: weight each asset-class rate by its share, then subtract fees. The PAG's illustrative example (5% short-term, 45% fixed income, 20% Canadian, 20% U.S., 10% international equities) gives 4.8% before fees and 3.5% after an assumed 1.3% fee. At 2.1% inflation that is about 1.4% real. The PAG stresses the example is not an asset-allocation recommendation. [PAG 2026, section 6]

### Where the guideline numbers come from

Each rate is a weighted blend of public sources, rounded to 0.1% [PAG 2026, sections 3 and 4]:

- **Inflation:** five sources at 20% each: the Québec Pension Plan actuarial report, the Canada Pension Plan actuarial report, a 2025 industry and public survey, the Bank of Canada target, and historical CPI inflation from 1991 to 2025 (2.09%).
- **Equities:** five sources equally weighted: the two actuarial reports, the survey, 50 years of historical real returns re-inflated at the guideline inflation rate, and the Shiller earnings yield (a valuation-based forecast); then less the 0.5 point safety margin.
- **Fixed income:** the two actuarial reports (each less 0.75 points), the survey, and a 40% weight on the current yield to maturity of the Canadian bond index. Historical averages were dropped in 2020 as outliers.

The primary sources behind it:

- **Office of the Chief Actuary, 32nd Actuarial Report on the Canada Pension Plan** (as at 31 December 2024; tabled 8 December 2025; revised version tabled 27 May 2026). Best-estimate assumptions: price inflation 2.0% from 2027; real wage growth 0.8%; average real return on base CPP assets 4.05% over 2025 to 2099. By asset type, the assumed real return is 4.2% for public equities throughout, and in the long run (2042 on) 1.4% for marketable bonds and 0.5% for cash, before expenses. These are assumptions for a very large pension fund, not for a household. [CPP32, Table 1, Table 66]
- **Bank of Canada.** The joint statement of 5 November 2026 renews the framework: "The inflation target will continue to be 2%, the midpoint of the 1% to 3% inflation-control range", measured as the 12-month change in the consumer price index, for "another five-year period, ending December 31, 2031". [BoC 2026]

### Forward-looking guideline versus history

The PAG Addendum publishes the historical series the committee used. Over 1976 to 2025 the nominal geometric returns were far above the forward-looking guideline, mostly because inflation and bond yields were much higher for much of that period. [PAG Addendum 2026, "50 Years Data" tab]

| 1976 to 2025, annual data | Nominal geometric return | Standard deviation | PAG 2026 guideline |
|---|---|---|---|
| T-bills (FTSE 91-day) | 5.5% | 4.6% | 2.4% |
| Bonds (FTSE Universe) | 7.6% | 7.9% | 3.2% |
| Canadian equities (S&P/TSX Composite) | 10.5% | 15.9% | 6.3% |
| U.S. equities (S&P 500, in CAD) | 12.7% | 15.6% | 6.4% |
| International equities (MSCI EAFE, in CAD) | 10.1% | 18.9% | 6.6% |
| Emerging markets (blended series) | 10.9% | 24.0% | 7.5% |
| Inflation | 3.5% | 2.8% | 2.1% |

The PAG explains why it does not project from history alone: "Projecting the future by relying solely on historical returns would suggest an expectation that the future will mirror the past, which is not always a reasonable expectation." This matters for any method below that replays history. [PAG 2026, section 4(b)(VIII)]

### Options a planner tool has

| Option | What it needs | Trade-off |
|---|---|---|
| One real return for the whole portfolio | 1 number | Simplest; everything is in today's dollars; cannot distinguish accounts with different mixes, and hides the nominal amounts that tax and benefit rules work on |
| One nominal return plus inflation | 2 numbers | Lets rules that are indexed differently (wages at inflation + 1%, for instance) be modelled |
| Per-asset-class rates, an asset mix, a fee, and inflation | about 8 rates plus mix and fee | Follows the PAG's own method; default values can be cited to a named edition; more to enter and explain |

Whichever option is used, the PAG is an annual publication, so any shipped default has an edition date.

## Longevity

### Terms

- **Period life expectancy:** average remaining years if this year's death rates applied for the rest of a person's life. It is what Statistics Canada's life tables report.
- **Cohort life expectancy:** the same, but allowing death rates to keep improving in future years. It is higher, and closer to what a living person should expect.
- **Survival probability:** the chance that a person of a given age today is still alive at a later age.
- **Longevity risk:** the risk of outliving one's money.

Life expectancy is an average: roughly half of people live longer. That is why planning guidelines use a survival probability instead.

### What the guidelines and actuaries say

**PAG 2026.** "It is recommended to assume a projection period for clients where the probability of outliving their capital is no more than 25%." It also encourages mortality sensitivity analyses "(e.g., +/- 5 years), given the dramatic effects that may result when the projection period is changed by a relatively small number of years". [PAG 2026, section 4(e)]

Excerpt of the PAG 2026 probability-of-survival table: the age that a person of the given current age has the stated chance of living beyond. "M/F" is a male/female couple and means at least one of them is alive. The full table runs from age 20 to 100 in 5-year steps and also has male/male and female/female couple columns.

| Current age | 50%: M | F | M/F | 25%: M | F | M/F | 10%: M | F | M/F |
|---|---|---|---|---|---|---|---|---|---|
| 40 | 90 | 92 | 95 | 95 | 97 | 99 | 98 | 101 | 102 |
| 50 | 89 | 92 | 95 | 94 | 97 | 98 | 98 | 100 | 101 |
| 60 | 89 | 91 | 94 | 94 | 96 | 98 | 98 | 100 | 101 |
| 65 | 89 | 91 | 94 | 94 | 96 | 98 | 98 | 100 | 101 |
| 70 | 89 | 91 | 94 | 94 | 96 | 98 | 98 | 100 | 101 |

The table is built from the Canadian Institute of Actuaries' CPM2014 pensioners' mortality table, projected with CPM Improvement Scale B. Pension-plan members live longer than the general population; the PAG accepts that bias as "a more conservative approach". It adds that people who are financially comfortable and in good health "may find their life expectancy more toward the left end of the chart (the 10% survival group)", and that the table overestimates for smokers and people in fragile health. [PAG 2026, section 4(e)]

**Office of the Chief Actuary (CPP32), general Canadian population.** [CPP32, Tables 1, 43 and 44]

| Remaining life expectancy in 2025 | Men | Women |
|---|---|---|
| At 65, period basis (no future improvement) | 20.3 years | 22.8 years |
| At 65, cohort basis (with assumed improvement) | 21.6 years | 24.1 years |
| At 60, cohort basis | 26.1 years | 28.8 years |
| At 50, cohort basis | 35.8 years | 38.7 years |
| At 40, cohort basis | 45.8 years | 49.0 years |

The report assumes death rates keep improving by 1.0% a year below age 90, 0.6% at 90 to 94 and 0.2% at 95 and over, reached by 2039. It started from Statistics Canada's 2019 life table (period life expectancy at 65 of 19.5 years for men and 22.3 for women) and deliberately excluded the 2020 to 2023 tables as distorted by COVID-19 and opioid deaths. [CPP32, section on mortality]

**Statistics Canada, latest life tables (2022 to 2024, released 13 January 2026), period basis.** [StatCan life tables]

| Remaining life expectancy, 2022 to 2024 | Men | Women |
|---|---|---|
| At 65, Canada | 19.4 years | 22.2 years |
| At 65, British Columbia | 20.0 years | 22.9 years |
| At 60, British Columbia | 24.0 years | 27.3 years |

British Columbia runs about half a year to three-quarters of a year above the national figure at 65. These are period figures, so they sit below the cohort figures above.

So for a 65-year-old man, three defensible "how long" answers are about 87 (the cohort average), 89 (the PAG median), and 94 (the PAG 25% planning age).

### A couple

For a couple, money must last until the second death. If the two lives are treated as independent, the chance at least one is alive at a future date is 1 - (1 - pA) x (1 - pB), where pA and pB are each person's survival probabilities. This is why the couple columns above are 1 to 5 years later than either individual column. Spending, benefits and tax change at the first death; that is the survivor case, covered by other tickets.

### What data a tool would need

| Option | Data shipped | What it can and cannot tell |
|---|---|---|
| A single planning age per person, entered by the household | none | Simple and transparent; the household must choose the age with no guidance on its likelihood |
| A lookup of the PAG table | about 17 rows by 20 columns, roughly 1 KB | Gives the guideline's 25% and 10% planning ages; fixed 5-year age steps; assumes partners of the same age; copyright, no reuse licence stated |
| Survival curves computed from a mortality table | death rates by age and sex: about 110 ages x 2 sexes, a few KB; more if improvement factors by year are included | Can show "chance at least one of you is alive at age X" for partners of different ages; needs a choice of table (general population or pensioners) and of improvement assumption, each of which moves the answer by years |

Mortality table sources: Statistics Canada life tables (Table 13-10-0114-01; three-year estimates for Canada and nine provinces including BC; single ages 0 to 110 and over; by sex; death rates and life expectancy among nine elements; period basis; Statistics Canada Open Licence), the CPP32 tables (general population, with improvement assumptions), and the CIA's CPM2014 tables that the PAG uses.

## Sustainable spending

### The 4% rule and where it comes from

**Bengen (1994).** William Bengen tested, for each U.S. retirement start year from 1926, how long a portfolio lasted when the retiree withdrew a fixed percentage of the starting balance in year one and then that dollar amount adjusted for inflation every year after. Data: Ibbotson's *Stocks, Bonds, Bills and Inflation* yearbook; portfolio of 50% common stocks and 50% intermediate-term Treasuries, rebalanced; all assets in tax-deferred accounts. His conclusion: "Assuming a minimum requirement of 30 years of portfolio longevity, a first-year withdrawal of 4 percent ... followed by inflation-adjusted withdrawals in subsequent years, should be safe. In no past case has it caused a portfolio to be exhausted before 33 years." At 4.25% the worst case fell to 28 years. He recommended holding 50% to 75% in stocks. [Bengen 1994]

**The Trinity study (1998).** Cooley, Hubbard and Walz (AAII Journal, February 1998) recast the question as a **success rate**: the percentage of all past payout periods in which the portfolio ended above zero. Data: 1926 to 1995, S&P 500 and long-term high-grade corporate bonds; payout periods of 15 to 30 years; five stock/bond mixes; withdrawal rates of 3% to 12%; no adjustment for taxes or transaction costs. [Trinity 1998]

**What data it needs:** only the starting portfolio and a rate. **What it tells a household:** a portfolio-only spending level that survived every 30-year stretch of 20th-century U.S. history. **What it cannot tell:**

- **Anything about retirements much longer than 30 years.** Bengen's own figure for 50 years: "an 'absolutely safe' ... initial withdrawal level is 3 percent ... (This is also true for withdrawal rates as high as approximately 3.5 percent.)" Morningstar's base case falls from 3.9% at 30 years to 3.3% at 40 years. [Bengen 1994; Morningstar 2025]
- **Whether the U.S. record transfers.** Using 1900 to 2008 data for 17 countries, a 30-year horizon, no fees and a perfect-foresight asset mix, Pfau found SAFEMAX above 4% in only four countries (Canada 4.42%, Sweden 4.23%, Denmark 4.08%, United States 4.02%). With a fixed 50/50 stock/bond mix, 4% failed the SAFEMAX test in every country in that dataset. [Pfau 2010] A later study using returns from 38 developed countries concludes: "A 65-year-old couple willing to bear a 5 percent chance of financial ruin can withdraw just 2.31 percent per year". [Anarkulova et al. 2025, abstract]
- **Whether history's returns will repeat.** Morningstar uses forward-looking return assumptions and 1,000 simulated trials per portfolio, and reports 3.9% as "the highest starting safe withdrawal rate for retirees seeking a consistent level of inflation-adjusted spending" at 90% success over 30 years (data as of 30 September 2025; earlier editions: 3.3% in 2021, 3.8% in 2022, 4.0% in 2023, 3.7% in 2024). It found the highest rates came from portfolios holding 30% to 50% equities. [Morningstar 2025]
- **Fees and taxes.** The studies above exclude them. The withdrawal is a gross amount: it has to cover investment fees and income tax as well as spending.
- **Other income.** The rule looks at the portfolio alone. CPP, OAS and other income are outside it, as is a bridge period before benefits start.
- **Adaptation.** It assumes the retiree never changes spending, whatever happens. Real households can, which is what the variable approaches model.

### Variable approaches

Each rule below fits inside a year-by-year projection: it reads the portfolio value and last year's spending and returns this year's spending.

**Percentage of portfolio.** Spend a fixed percentage of the portfolio's current value each year. [Vanguard 2018]
- *Needs:* one percentage.
- *Can tell:* by construction the portfolio is never exhausted.
- *Cannot tell:* what spending will be; it rises and falls fully with markets. Vanguard places it at one end of a spectrum: "the dynamic spending rule with an unlimited ceiling and unlimited floor". Morningstar tested it with a floor at 90% of the initial amount. [Morningstar 2025]

**Dynamic spending with a ceiling and floor (Vanguard).** Compute a stated percentage of last year-end's portfolio; then limit the change from last year's real spending to a ceiling and a floor, "such as a 5% ceiling (increase) and a -2.5% floor (decrease)". [Vanguard 2018]
- *Needs:* a percentage, a ceiling, a floor, and each year's inflation.
- *Can tell:* how much smoothing costs: a 0% ceiling and 0% floor is the 4%-rule style ("dollar plus inflation"); unlimited is percentage-of-portfolio.
- *Cannot tell:* a floor means the portfolio can still run out.

**Guardrails (Guyton and Klinger, 2006).** Start from an initial withdrawal rate and raise spending with inflation, with decision rules. As tested in the 2006 paper [Guyton and Klinger 2006]:
- *Withdrawal rule:* no inflation increase after a year in which the portfolio's total return was negative, with no make-up later (the paper adopts a modified version that freezes less often).
- *Capital preservation rule:* if the current withdrawal rate has risen more than 20% above the initial rate, cut the year's withdrawal by 10%. Not applied in the last 15 years of the plan.
- *Prosperity rule:* if the current withdrawal rate has fallen more than 20% below the initial rate, raise the year's withdrawal by 10%.
- *Portfolio management rule:* which assets to sell first; this is a drawdown concern.
- *Needs:* initial rate, the two thresholds, the adjustment size, the plan's end age, yearly inflation and portfolio return.
- *Can tell:* in the authors' Monte Carlo tests on U.S. data (1973 to 2004 and 1928 to 2004 return statistics, 40-year horizon), "initial withdrawal rates of 5.2-5.6 percent are sustainable at the 99 percent confidence standard for portfolios containing at least 65 percent equities"; with 50% equities, as low as 4.6%.
- *Cannot tell:* how deep cuts will go. Repeated 10% cuts compound. Morningstar notes guardrails cash flows "look volatile on a stand-alone basis" and that non-portfolio income steadies the total. [Morningstar 2025]

**Variable percentage withdrawal (VPW).** A community-developed method (Bogleheads and Financial Wisdom Forum members) that "uses an increasing percentage to determine withdrawals from a portfolio during retirement"; each year's withdrawal is that year's percentage times the current balance. The percentage depends on age and asset mix: at 65 the published table gives 4.4% for 30% stocks up to 5.2% for 70% stocks, rising with age, with a suggested cap of 10%. The Canadian worksheet takes CPP/QPP and OAS amounts and covers the gap before they start. [finiki VPW]
- *Needs:* age (the younger partner's for a couple), balance, asset mix, and the percentage table or the growth assumptions behind it.
- *Can tell:* a spending level that uses up the portfolio over the planning horizon without running out early: "VPW will never prematurely deplete the portfolio."
- *Cannot tell:* next year's income, which changes every year; and nothing past the table's horizon, for which the page suggests an annuity at around 80.

**Summary of what the evidence says about flexibility.** Morningstar's 2025 report tests eight flexible methods against its base case, four of them new that year, and reports that "retirees can withdraw up to 5.7% of their starting portfolio balance by adopting a more flexible approach". Two of the new methods reached 5.7%. The price is spending that varies from year to year. [Morningstar 2025]

## Uncertainty

### Sequence-of-returns risk

**Sequence-of-returns risk** is the dependence of an outcome on the order in which returns arrive, not just their average. While a household is withdrawing, losses early on are worse than the same losses later, because withdrawals are taken from a shrunken portfolio and that money is not there for the recovery. Bengen's paper is built on this point: the mistake of his hypothetical planner was "assuming that average returns and average inflation rates are a sound basis for computing how much a client can safely withdraw". He shows that the 1973 to 1974 decline hurt portfolios whose withdrawals began "as much as 20 or more years earlier". In Guyton and Klinger's failed simulations, no failures occurred in the first decade and about 55% occurred in the third: the damage is done early and shows up late. [Bengen 1994; Guyton and Klinger 2006]

An invented example, computed for this primer. A $1,000,000 portfolio funds $40,000 a year in today's dollars, withdrawn at the start of each year, for 30 years. The real returns are three years of -15% and 27 years of +5.5%, which compound to 3.25% a year however they are ordered.

| Order of the same 30 returns | Result |
|---|---|
| The three bad years come first | Money runs out after 24 years |
| The three bad years come last | Lasts 30 years with about $990,000 left |
| Every year earns the 3.25% average | Lasts 30 years with about $562,000 left |

Two consequences for a planner: a projection using one steady rate cannot show this risk at all, and the years just before and after the retirement date are the ones where it bites hardest.

### Four ways to model it

**1. A single steady rate (deterministic projection).** Every year earns the same assumed return.
- *Data shipped:* the rates themselves, for example the PAG's ten figures. A few hundred bytes.
- *Computation:* one projection: one step per year of the plan, roughly 40 to 70 steps.
- *Can tell:* the central case; how levers compare under identical assumptions; instant recalculation.
- *Cannot tell:* anything about sequence risk or the range of outcomes. It shows one line that will not happen. The PAG's 0.5 point equity deduction is a partial allowance for this. The Every Dollar Counts calculator works this way. [PAG 2026; Every Dollar Counts]

**2. Fixed stress scenarios.** A small set of hand-written adverse cases, each run as a deterministic projection: lower returns throughout, a market fall in the first years of retirement, higher inflation, a longer life.
- *Data shipped:* a few numbers per case, written by the authors. No external data.
- *Computation:* one projection per case.
- *Can tell:* whether the plan survives named adversities; easy to explain; matches what the PAG asks for ("scenario testing using an adjusted rate of return", mortality "+/- 5 years", "present alternate scenarios"). The "minimum required rate of return" the PAG mentions is the inverse question: what steady return does this plan need to succeed. Morningstar's 2025 report stress-tests four cases of this kind: poor early returns, high early inflation, early retirement, and late-life care costs. [PAG 2026; Morningstar 2025]
- *Cannot tell:* how likely any case is; and it only covers cases someone thought to write.

**3. Historical sequences (backtesting).** Run the plan once for each historical start year, using the actual returns and inflation that followed. This is Bengen's method.
- *Data shipped:* an annual series of total returns for each asset class, plus inflation. Size is small: 66 years x 7 series is under 500 numbers, about 5 KB as JSON. The constraints are licensing and, for Canada, the length of history available, not size (see the table below).
- *Computation:* one projection per start year: tens to about 150 projections.
- *Can tell:* how the plan would have fared through real episodes, with real combinations of returns and inflation; the worst case and the share of start years that succeeded.
- *Cannot tell:* probabilities for the future. The start years overlap heavily, so 66 years of data holds only two independent 30-year periods and no complete 50-year retirement for most start years. Results inherit the period and country chosen: Canadian equities returned 10.5% nominal over 1976 to 2025 against a 6.3% guideline. The well-known results come from U.S. data. [PAG Addendum 2026; PAG 2026]

**4. Monte Carlo simulation.** Generate thousands of artificial return sequences by random draws, run the plan through each, and report the spread of outcomes (percentiles) and the share that succeeded. Two families: *parametric* (draw from a distribution defined by a mean, standard deviation and correlations) and *bootstrap* (draw years or blocks of years from history).
- *Data shipped (parametric):* a mean and standard deviation per asset class and a correlation matrix: about 30 numbers for six classes. The PAG gives means but "No guideline is provided on standard deviation for each asset class"; its Addendum gives historical standard deviations and 10- and 20-year correlation matrices "for information purposes". The CPP report gives expected one-year volatility for whole portfolios: 10.7% for a 70% equity, 30% fixed income reference portfolio and 8.3% for about 55/45. [PAG 2026, section 3(f); PAG Addendum 2026; CPP32]
- *Data shipped (bootstrap):* the same historical series as method 3.
- *A required conversion.* The PAG rates are geometric means; random draws need arithmetic means. The PAG gives the formulas: for equities, AM = GM + 0.5% + σ²/2 (adding back the safety margin); for other assets, AM = GM + σ²/2. Example: Canadian equities at 6.3% with a 15.9% standard deviation gives about 8.1%. [PAG 2026, section 3(b)]
- *Computation:* trials x years x the cost of one year's step. Published practice ranges from 1,000 trials (Morningstar) to 10,000 (Vanguard's model); the PAG's own safety margin came from a 300,000-trial analysis. At 10,000 trials and 60 years that is 600,000 year-steps per scenario. [Morningstar 2025; Vanguard 2018; PAG 2026] As an indication only: a bare loop written for this primer (two correlated asset classes, one withdrawal, no tax or benefit rules) ran 10,000 trials of 60 years in about 30 milliseconds and 100,000 trials in about 0.4 seconds, in Node.js 24 on a 2017-era desktop processor. A real yearly step with tax, benefits and several accounts will cost many times more, so the cost of Monte Carlo in practice is the cost of one full projection multiplied by the number of trials.
- *Reproducibility:* showing the same result twice needs a random number generator that can be seeded. JavaScript's built-in `Math.random()` cannot be, so the tool would carry its own small generator. (Language fact from the MDN reference, not re-read for this primer.)
- *Can tell:* the range of outcomes including sequence risk; a success percentage; the effect of a spending rule across many futures. It is the method the guardrails and Morningstar results rest on.
- *Cannot tell:* true probabilities. The output is only as good as the assumed distribution. The Addendum's correlations show how unstable such estimates are: Canadian equities against fixed income is 0.30 over 2016 to 2025 and 0.01 over 2006 to 2025, each from annual data. A success rate also hides how badly the failures fail and whether a modest spending cut would have rescued them. [PAG Addendum 2026]

### Historical series: who publishes what

| Source | Coverage | Licence or terms | Notes |
|---|---|---|---|
| PAG 2026 Addendum, "50 Years Data" tab | Canada, annual, 1960 to 2025: T-bills, bonds, Canadian, U.S. and international equities, emerging markets, inflation | "© 2026 Institute of Financial Planning", "© 2026 FP Canada Standards Council"; no reuse licence stated in the file | 230 KB spreadsheet. Underlying indices are FTSE, S&P and MSCI products. Published "for transparency and replicability" |
| Jordà-Schularick-Taylor Macrohistory Database, release 6 | 18 advanced economies, annual, 1870 to 2020. United States: equity and bond total returns, bill rates, consumer prices. **Canada: consumer prices and long-term interest rate from 1870 and short-term rate from 1934, but the equity, bond, bill and housing return columns are empty** | Creative Commons Attribution-NonCommercial-ShareAlike 4.0; citation required | 1.4 MB Excel file, 2,718 country-year rows. Non-commercial and share-alike conditions apply to anything built on it. Checked in the release 6 file itself |
| Statistics Canada (CPI, life tables) | Canada and provinces | Statistics Canada Open Licence: may "use, reproduce, publish, freely distribute, or sell"; attribution wording required | Covers inflation and mortality, not investment returns |
| Dimson-Marsh-Staunton (used by Pfau and by the PAG for emerging markets) | 1900 on, many countries | Commercial | Not freely redistributable |
| Shiller's U.S. stock market data (`ie_data.xls`) | United States, monthly from January 1871: stock prices, dividends, earnings, interest rates, consumer price index | The page offers the file for download and states no licence or reuse terms | U.S. only |

The only Canadian annual return series located is the PAG Addendum's, which starts in 1960. Longer histories found are for the United States.

## FIRE vocabulary

FIRE stands for "financial independence, retire early". The terms below come from online communities and calculators; no standards body defines them, so each calculator's formula is the definition in practice. The calculators cited are commentary-grade sources.

**FI number (also FIRE number).** The portfolio size at which a household is treated as financially independent.
- *Formula:* annual spending / safe withdrawal rate. WalletBurst: "(FIRE number) = (annual spending) / SWR". Every Dollar Counts calls this the "Traditional FIRE number ... the portfolio-only benchmark: annual retirement spending divided by the safe withdrawal rate", excluding CPP, OAS and pensions, with a default rate of 4.0%. At 4% it is 25 times annual spending.
- *Example (invented):* spending of $60,000 a year gives $1,500,000 at 4.0%, $1,538,000 at 3.9% and $1,818,000 at 3.3%.
- *Canadian variant:* Every Dollar Counts also computes a "CPP/OAS-adjusted FIRE number", which is age-dependent: it funds any shortfall in the bridge years before benefits begin, then discounts the smaller post-benefit need back to that age.
- *What it hides:* the withdrawal rate carries all the assumptions in the previous sections (horizon, returns, fees, taxes, fixed spending).

**Coast FIRE.** WalletBurst: "Coast FIRE is when you have enough in your retirement accounts that without any additional contributions" the balance will grow to the FI number by a chosen retirement age. Work still has to cover current living costs, but no further saving is needed.
- *Formula:* "(Coast FIRE number) = (annual spending) / ( SWR * (1 + n)^t )", where n is the real growth rate and t the years until retirement. WalletBurst derives n by subtracting inflation from a growth rate that defaults to 7%. Every Dollar Counts discounts its CPP/OAS-adjusted target "from the retirement age at the expected real return".
- *Example (invented):* an FI number of $1,500,000 needed in 20 years is a Coast FIRE number of about $685,000 at 4% real growth, and about $1,136,000 at 1.4% real growth. The result is very sensitive to the real return assumed.

**Barista FIRE.** WalletBurst: "Barista FIRE is where the returns from your invested assets cover most, but not all of your living expenses", with part-time or lower-paid work covering the rest. Its calculator takes a target age, the monthly income expected from that work, and retirement spending, and projects net worth by compound growth. The page gives no closed-form "Barista FIRE number". A common formulation, (annual spending - part-time income) / SWR, was not confirmed against a published calculator in this research.
- *Relation to the planner's capabilities:* Barista FIRE is a phased retirement described from the portfolio's side.

**How these relate.** All three are outputs of a projection, not levers or assumptions. Each collapses a full projection into one number by assuming a constant real return and a constant withdrawal rate, so each inherits the limits of the single steady rate and of the 4% rule.

## Open questions and caveats

- **Trinity study tables not verified.** The AAII page's tables are images. The widely quoted success rates (for example 95% for 4% over 30 years with a 50/50 mix) rest on secondary commentary here. The page reached also displayed only one of the three authors.
- **Bengen's later revisions not verified.** Secondary sources say Bengen later raised his figure to about 4.5% and then 4.7% using more asset classes. Not checked against his own publications.
- **Anarkulova, Cederburg, O'Doherty and Sias: abstract only.** The published abstract (Journal of Pension Economics and Finance, online 17 February 2025) gives 2.31%. Commentary usually quotes 2.26%, apparently from an earlier working-paper version; the two were not reconciled. The method (commentary describes resampling blocks of history across countries, 1890 to 2019, with mortality) was not read in the paper itself. It is the strongest published challenge to 4% and is contested: critics dispute its sampling choices and the relevance of pooling countries whose markets failed.
- **VPW's construction not verified at source.** The percentages come from an amortisation-style calculation using assumed real returns and a horizon near age 100; the defining Bogleheads pages refused automated access, so the description rests on the finiki wiki page, which does not state the growth assumptions.
- **Vanguard paper edition.** The copy read is the Australian edition (August 2018) of "From assets to income", hosted by a third party. Vanguard's first paper on the rule dates from 2013 and was not read.
- **Barista FIRE formula** and **Lean/Fat FIRE** definitions: no source confirmed.
- **No cohort (improvement-adjusted) figures for British Columbia.** Statistics Canada publishes period life tables by province; the Chief Actuary's cohort figures are national. A tool computing survival curves for BC residents would have to combine a BC period table with a national improvement assumption, or use national figures.
- **CPM2014 is a 2014 table.** The PAG still projects it with the 2014 improvement scale (CPM-B). Whether newer CIA improvement scales would move the planning ages was not investigated.
- **PAG table assumes partners of the same age.** It has one "current age" column. A couple with an age gap needs survival curves, or a judgement call.
- **PAG internal wording.** The PAG describes itself as for "10+ years" projections but also says "We have selected 10 years as our projection period" and updates yearly. A 40- to 60-year projection uses its rates as a constant, which the PAG accepts provided the plan is reviewed. Its Addendum labels one 50-year summary row "1975 - 2024" while the values match 1976 to 2025; this primer used the rows labelled 1976 to 2025.
- **Licence gaps.** The PAG and its Addendum state copyright and no reuse terms; whether a tool may ship the guideline rates as defaults (ten numbers, with attribution) or the survival table is a question for the publishers. The Addendum's return series derive from FTSE, S&P and MSCI indices, whose own terms were not checked. Shiller's page states no terms at all, which is not the same as permission. The Canadian Institute of Actuaries' *Report on Canadian Economic Statistics* (an annual series reaching back to 1924) may be the longest Canadian return history; search listings suggest it is restricted to members, and neither its contents nor its terms were confirmed.
- **Canadian history is short.** With returns from 1960 only, a Canadian historical-sequence test has 66 start years, few of them with a full retirement after them. Using U.S. history instead answers a different question.
- **Contested: are Monte Carlo probabilities meaningful?** Simple parametric draws treat each year as independent, while some researchers argue markets show long-run mean reversion (making history-based results safer than random draws suggest) and others that returns have fatter tails. Morningstar's report cites work arguing that a 50% success probability can be viable when spending adapts. No primary source settles this.
- **Contested: forward-looking versus historical returns.** Bengen-style results use realised U.S. history; the PAG and Morningstar use forward-looking estimates that are lower. A tool has to say which it uses.
- **Not covered here.** Tax on withdrawals, RRIF minimums, CPP/OAS amounts and benefit timing, and the survivor case belong to other tickets. Every withdrawal rate in this primer is before tax.
- **Research tooling.** The web search and fetch tools were rate-limited partway through; several sources were fetched directly over HTTP and read from the publishers' own files and data service. Two sites refused automated access (the AAII article to a direct fetch, the Bogleheads wiki to the fetch tool) and were not pursued further. Items listed above as "not read" or "not verified" are the ones that could not be reached within the budget.

## Sources

Primary sources read for this primer:

- **[PAG 2026]** Bachand, Cormier, Dedman, Dupras, Felix, Hearne and Staples, *2026 Projection Assumption Guidelines*, FP Canada Standards Council and Institute of Financial Planning, April 2026. https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf (summary sheet: https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026-sheet.pdf; landing page: https://institutpf.org/en/projection-assumption-guidelines)
- **[PAG Addendum 2026]** *Addendum to the 2026 Projection Assumption Guidelines* (spreadsheet). https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026-addendum.xlsx
- **[IPF press release]** Institute of Financial Planning, release announcing the 2026 guidelines and their 30 April 2026 effective date. https://institutpf.org/en/communique/linstitut-de-planification-financiere-et-fp-canada-et-publient-les-normes-dhypotheses-de-projection-2026
- **[CPP32]** Office of the Chief Actuary, *Actuarial Report (32nd) on the Canada Pension Plan as at 31 December 2024* (revised version). https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version
- **[BoC 2026]** *Joint Statement of the Government of Canada and the Bank of Canada on the Renewal of the Monetary Policy Framework*, 5 November 2026. https://www.bankofcanada.ca/2026/11/joint-statement-of-the-government-of-canada-and-the-bank-of-canada-on-the-renewal-of-the-monetary-policy-framework-2026/ (framework page: https://www.bankofcanada.ca/core-functions/monetary-policy/renewing-canadas-monetary-policy-framework/)
- **[StatCan licence]** Statistics Canada Open Licence. https://www.statcan.gc.ca/en/reference/licence
- **[Bengen 1994]** William P. Bengen, "Determining Withdrawal Rates Using Historical Data", *Journal of Financial Planning*, October 1994 (FPA reprint, March 2004). https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf
- **[Trinity 1998]** Cooley, Hubbard and Walz, "Retirement Savings: Choosing a Withdrawal Rate That Is Sustainable", *AAII Journal*, February 1998. https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable (text read; tables not)
- **[Guyton and Klinger 2006]** Jonathan T. Guyton and William J. Klinger, "Decision Rules and Maximum Initial Withdrawal Rates", *Journal of Financial Planning*, March 2006. https://www.financialplanningassociation.org/sites/default/files/2021-11/2006%20-%20Guyton%20and%20Klinger%20-%20Decision%20Rules%20and%20SWR%20%281%29.PDF
- **[Pfau 2010]** Wade D. Pfau, "An International Perspective on Safe Withdrawal Rates: The Demise of the 4 Percent Rule?", *Journal of Financial Planning*, December 2010. https://www.financialplanningassociation.org/sites/default/files/2021-10/DEC10%20JFP%20Pfau%20PDF.pdf
- **[Morningstar 2025]** Morningstar, *The State of Retirement Income: 2025*, December 2025 (data as of 30 September 2025). https://assets.contentstack.io/v3/assets/blt9415ea4cc4157833/bltb73b87c5d0c70ead/The_State_of_Retirement_Income_2025.pdf
- **[Vanguard 2018]** Smart, Zahm, Geysen and Jaconetti, *From assets to income: A goals-based approach to retirement spending*, Vanguard, August 2018 (Australian edition; third-party host). https://www.firstlinks.com.au/uploads/whitepapers/Vanguard-assets-to-income-wp.pdf
- **[JST]** Jordà-Schularick-Taylor Macrohistory Database, release 6 (page and Excel file). https://www.macrohistory.net/database/
- **[StatCan life tables]** Statistics Canada, Table 13-10-0114-01, "Life expectancy and other elements of the complete life table, three-year estimates, Canada, all provinces except Prince Edward Island", released 2026-01-13; values for 2022 to 2024 retrieved from Statistics Canada's web data service. https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1310011401
- **[Anarkulova et al. 2025]** Anarkulova, Cederburg, O'Doherty and Sias, "The safe withdrawal rate: evidence from a broad sample of developed markets", *Journal of Pension Economics and Finance*, published online 17 February 2025 (abstract only). https://www.cambridge.org/core/journals/journal-of-pension-economics-and-finance/article/safe-withdrawal-rate-evidence-from-a-broad-sample-of-developed-markets/5D6C1EBBAFE135FC27D236C9F46E677F
- **[Shiller]** Robert Shiller, online data page for U.S. stock market data. https://shillerdata.com/

Secondary and community sources (commentary-grade):

- **[finiki VPW]** finiki, the Canadian financial wiki, "Variable percentage withdrawal". https://www.finiki.org/wiki/Variable_percentage_withdrawal (defining thread, not read: https://www.bogleheads.org/forum/viewtopic.php?t=120430)
- **[Every Dollar Counts]** Canadian FIRE and Coast FIRE calculator, methodology section. https://everydollarcounts.ca/calculators/fire
- **[WalletBurst]** Coast FIRE calculator, https://walletburst.com/tools/coast-fire-calc/ and Barista FIRE calculator, https://walletburst.com/tools/barista-fire-calc/

Named but not read (see caveats):

- Canadian Institute of Actuaries, *Final Report: Canadian Pensioners' Mortality* (CPM2014), February 2014, as cited by the PAG. https://www.cia-ica.ca/app/themes/wicket/custom/dl_file.php?p=34827&fid=13818
- MDN Web Docs, `Math.random()`. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random

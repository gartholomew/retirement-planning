# Drawdown strategies and benefit timings worth comparing

Research primer for ticket #5 on the v1 planning map. It lays out options and evidence; it makes no design decisions.

- **Jurisdiction:** Canada, British Columbia. Two-person household. All examples are invented.
- **Written:** November 2026. Every figure names its year and the page it was read from.
- **Draft status:** first draft, pushed early. Sections marked **[not yet sourced]** state the commonly given reasoning without a verified source; each is listed under "Open questions and caveats" until a source is added.

## Findings

1. **CPP's start-age adjustment is large and is set by law.** A CPP retirement pension started before 65 is cut by 0.6% a month (36% at 60); started after 65 it grows by 0.7% a month (42% at 70); nothing is gained after 70. On the factors alone, a pension started at 70 is about 2.2 times the same pension started at 60 (1.42 / 0.64). [S1][S4]
2. **OAS deferral is smaller and one-directional.** OAS cannot start before 65; each month of delay after 65 adds 0.6%, to a maximum of 36% at 70. [S3]
3. **The Chief Actuary's latest review found the base CPP factors actuarially appropriate.** The 32nd CPP Actuarial Report (as at 31 December 2024) calculated 0.6% and 0.7% for the base CPP, the same as the legislated factors, and lower factors (0.4% and 0.5%) for the newer "additional" CPP. "Appropriate" here means cost-neutral to the plan as a whole, not neutral for any one person. [S4]
4. **Simple break-even ages fall well inside average life expectancy.** Ignoring tax, investment returns and survivor effects, deferring CPP from 65 to 70 breaks even at about age 82 and deferring OAS from 65 to 70 at about age 84 (this primer's own arithmetic from the legislated factors). The Chief Actuary's cohort life expectancy at 65 in 2025 is 21.6 years for men and 24.1 for women, i.e. to about 87 and 89. [S4]
5. **Few people defer, but more than before.** In 2024 about 22% of men and 23% of women started CPP at 60, the lowest since 1987; starts at 70 rose from 1 to 2% in 2018 to over 7% in 2024. [S4]
6. **Deferring CPP does not raise the survivor's pension.** A survivor aged 65 or over receives 60% of the deceased's retirement pension "with no actuarial adjustment", and the combined survivor-plus-own pension is capped (for the base CPP) at the maximum retirement pension at 65. OAS has no survivor continuation in the sources read so far. A couple's deferral gain therefore ends at the deferrer's death. [S4]
7. **Retiring early interacts with CPP deferral.** The CPP contributory period runs until the pension starts or age 70. Zero-earning years before 65 count against the average unless they fit in the general drop-out (17% of months, about 8 years at 65); low-earning years after 65 can be excluded. So for someone who stops work well before 65, waiting from 60 to 65 earns less than the headline 36%, while waiting from 65 to 70 earns the full 42%. [S4]
8. **The OAS recovery tax is assessed per person, on net income, at 15%.** For 2026 income the threshold is $95,323 and OAS is fully recovered at about $155,320 (ages 65 to 74) or $161,320 (75 and over). Any drawdown strategy that changes one person's net income in a year can change it. [S2]
9. **Drawdown order and benefit timing are one decision, not two.** Deferring benefits means drawing more from savings in the early years; which account that comes from determines tax in those years and the size of later forced withdrawals. A projection has to model them together to compare them. **[reasoning; evidence on size of effect not yet sourced]**
10. **The measure chosen decides the winner.** Lifetime tax, sustainable spending and after-tax estate can rank the same two scenarios differently, and estate-at-a-fixed-age results depend heavily on the age chosen. **[not yet sourced]**

## Terms

- **Drawdown strategy** (glossary term): the rule for which accounts fund spending in retirement, and in what order.
- **Benefit timing** (glossary term): the ages at which each person starts their government retirement benefits (CPP and OAS).
- **CPP (Canada Pension Plan):** an earnings-related, contributory public pension. The **base CPP** is the original plan; the **additional CPP** is the enhancement phased in from 2019. [S4]
- **OAS (Old Age Security):** a residence-based public pension payable from 65, funded from general revenue. [S3]
- **OAS recovery tax** (often called the "clawback"): repayment of OAS when an individual's net income exceeds a threshold. [S2]
- **RRSP / RRIF:** tax-deferred registered accounts. Contributions are deducted from income; withdrawals are taxed as income. An RRSP must be converted (usually to a RRIF) by the end of the year its owner turns 71, after which minimum annual withdrawals apply. **[not yet sourced]**
- **TFSA:** a registered account funded from after-tax money; growth and withdrawals are not taxed and do not count as income. **[not yet sourced]**
- **Non-registered account:** an ordinary taxable investment account. Interest and dividends are taxed each year; half of a realised capital gain is taxed. **[not yet sourced]**
- **Actuarial adjustment factor:** the monthly percentage by which a pension is reduced or increased for starting before or after 65. [S4]
- **Break-even age:** the age at which the cumulative payments from a later start catch up with those from an earlier start.
- **Longevity insurance:** protection against the cost of living longer than expected. A larger pension that is paid for life and indexed to inflation is longevity insurance.

## 1. Common drawdown strategies

Sourcing for this section is **[not yet sourced]** in this draft: the descriptions are definitional, and the reasoning is the argument usually given for each strategy. Evidence for each is listed under "Open questions and caveats".

All five strategies answer the same yearly question: given this year's after-tax spending need, how much comes from each person's RRSP/RRIF, TFSA and non-registered account?

### 1.1 Non-registered first (the conventional order)

- **What it is:** spend non-registered money first, then RRSP/RRIF, then TFSA.
- **Reasoning:** money inside registered accounts grows without yearly tax, so spending the taxable account first keeps the sheltered accounts growing longest. Only the gain portion of a non-registered withdrawal is taxed.
- **Known weakness:** the early years show very low taxable income (wasting low tax brackets and credits), while the untouched RRSP grows into large forced RRIF withdrawals later, which can push income into higher brackets, into the OAS recovery tax range, and into a large tax bill at the second death.
- **A projection needs:** per-account balances; for the non-registered account the adjusted cost base (to compute the taxable gain on each sale) and the yearly taxable interest and dividends; RRIF minimum withdrawals by age.

### 1.2 Early RRSP drawdown (sometimes called an "RRSP meltdown")

- **What it is:** withdraw from the RRSP/RRIF in the years between stopping work and the start of benefits or forced withdrawals, even beyond what spending requires.
- **Reasoning:** those years often have the household's lowest taxable income. Realising RRSP income then, at low rates, reduces later forced withdrawals, later OAS recovery tax, and the tax on the remaining balance at death.
- **Known weakness:** tax is paid earlier than it must be, which forgoes tax-deferred growth. Before 65, RRSP and RRIF withdrawals generally cannot be split with a spouse (see 3.2).
- **A projection needs:** the full tax calculation in every year (not just retirement-year averages), and a rule for where surplus after-tax withdrawals go (TFSA room first, then non-registered).

### 1.3 TFSA last

- **What it is:** leave the TFSA untouched until the other accounts are exhausted. Usually combined with 1.1 or 1.2.
- **Reasoning:** TFSA growth is never taxed, withdrawals do not count as income (so they cannot trigger the OAS recovery tax), and the balance passes to a spouse or estate without income tax. It is the most valuable account to hold longest and the best one to leave.
- **Known weakness:** a strict "last" rule ignores the TFSA's use as a pressure valve: drawing on it in a high-income year can keep net income under a bracket or recovery-tax threshold.
- **A projection needs:** TFSA contribution room per person per year, including room restored after withdrawals.

### 1.4 Proportional

- **What it is:** withdraw from every account each year in proportion to its share of total savings.
- **Reasoning:** it spreads taxable income evenly across retirement instead of bunching it early or late, without needing any tax forecast.
- **Known weakness:** it is blind to thresholds; it neither fills a cheap bracket nor avoids an expensive one.
- **A projection needs:** nothing beyond the other strategies; it is the simplest rule to implement and a useful baseline.

### 1.5 Filling brackets to a target income

- **What it is:** each year, withdraw from RRSP/RRIF until each person's taxable income reaches a target (the top of a chosen tax bracket, or just under the OAS recovery threshold), then meet remaining spending from non-registered and TFSA money. If the target exceeds spending, the surplus is saved to the TFSA or non-registered account.
- **Reasoning:** it is the explicit form of 1.2: use every year's cheap bracket room, never more. It generalises to a household by setting a target per person and using pension income splitting to equalise.
- **Known weakness:** the best target is not known in advance; it depends on future returns, longevity and tax rules. A fixed target can over- or under-shoot.
- **A projection needs:** the target as a lever (per person, indexed to inflation), current-year bracket and threshold data, and the surplus-reinvestment rule from 1.2.

## 2. CPP and OAS deferral

### 2.1 The rules

**CPP (figures confirmed on the page dated 2026-10-02):** [S1]

- Start any time from 60 to 70.
- Before 65: reduced 0.6% for each month (7.2% a year), to a maximum reduction of 36% at 60.
- After 65: increased 0.7% for each month (8.4% a year), to a maximum of 42% at 70.
- "There's no benefit to wait after age 70."

Cumulative effect by start age, from the 32nd CPP Actuarial Report, Table 118: 60 → 64.0%, 61 → 71.2%, 62 → 78.4%, 63 → 85.6%, 64 → 92.8%, 65 → 100%, 66 → 108.4%, 67 → 116.8% of the age-65 pension, continuing at 8.4 points a year to 142% at 70. [S4]

**OAS (page dated 2026-10-02):** [S3]

- Earliest start is 65. Each month of delay adds 0.6% (7.2% a year), up to 36% at 70.
- The maximum monthly OAS at 70 for October to December 2026 is $1,037.00.
- The Guaranteed Income Supplement (GIS, an income-tested top-up for low-income pensioners) and the Allowance cannot be received without OAS and do not grow with deferral; the page states there is no benefit to waiting for someone eligible for GIS.

**How the CPP amount itself is built matters for early retirees:** [S4]

- The base pension is 25% of average career pensionable earnings, with past earnings re-indexed to wages (the five-year average of the Year's Maximum Pensionable Earnings at take-up). After the pension starts it is indexed to prices.
- The contributory period runs from 18 to the month before the pension starts, or 70 if earlier. Years with no earnings in that period lower the average.
- The general drop-out removes the lowest 17% of months (about 8 years for a start at 65). Low-earning periods after 65 can also be excluded.
- The additional CPP has no drop-out; it uses the best 40 years.
- The maximum base CPP retirement pension at 65 in 2025 was $1,387.08 a month.

Consequence: for a fictional person who stops working at 55, waiting from 60 to 65 adds five more zero-earning years to the base-CPP average, partly offsetting the 36-point gain; waiting from 65 to 70 adds none. A projection that applies the headline factors to a single "CPP at 65" estimate will overstate the gain from 60 to 65 for early retirees unless that estimate already assumes no further contributions.

### 2.2 Break-even reasoning

A break-even calculation asks: how long must I live for the later, larger pension to have paid out more in total than the earlier, smaller one?

Worked from the legislated factors alone, in real (inflation-adjusted) terms, with no investment return, no tax and no survivor effects (this primer's arithmetic, not a sourced result):

| Comparison | Head start forgone | Extra per year after | Break-even age |
|---|---|---|---|
| CPP at 65 vs 60 | 5 × 0.64 = 3.2 | 0.36 | about 74 |
| CPP at 70 vs 65 | 5 × 1.00 = 5.0 | 0.42 | about 82 |
| CPP at 70 vs 60 | 10 × 0.64 = 6.4 | 0.78 | about 78 |
| OAS at 70 vs 65 | 5 × 1.00 = 5.0 | 0.36 | about 84 |

(Units are multiples of the age-65 annual pension.)

What moves the break-even age:

- **A positive real investment return** on the money not drawn from savings pushes it later.
- **Tax and the OAS recovery tax** move it either way, depending on which years have the higher marginal rate.
- **The contributory-period effect** in 2.1 pushes the 60-to-65 break-even later for early retirees.
- **Wage growth above price growth** pulls it earlier for CPP: the pension is wage-indexed until it starts. [S4]

For scale, the Chief Actuary's cohort life expectancy at 65 in 2025, including assumed future mortality improvement, is 21.6 years for men and 24.1 years for women. [S4] Those are averages over all CPP-area residents; a household's own health can differ in either direction.

### 2.3 The longevity-insurance argument

The break-even frame treats the decision as a bet on dying. The insurance frame treats it as protection against the expensive outcome, which is living a long time:

- CPP and OAS are paid for life and indexed to inflation. A bigger one covers more of spending no matter how long either person lives or what markets do.
- Dying early with a deferred pension leaves a smaller estate, but the person is not there to be short of money. Living to 95 on depleted savings is the outcome that hurts.
- Deferral converts market-exposed savings (spent during the bridge years) into guaranteed indexed income, reducing exposure to poor returns early in retirement.

This framing is the central argument of the 2020 National Institute on Ageing paper published with the FP Canada Research Foundation, whose executive summary concludes: "most Canadians in reasonable health who can afford to defer their CPP/QPP benefits should do so. The financial advantages are material." [S5] The full paper could not be retrieved for this draft (see caveats); that quotation is taken from the author's April 2021 handout, which reproduces it.

### 2.4 What Canadian actuarial and planning research concludes

- **Office of the Chief Actuary (primary):** the legislated base-CPP factors equal the factors the Chief Actuary calculated in both the 27th report (2015) and the 32nd report (2024). The method finds the factors that keep the plan's steady-state contribution rate unchanged whether everyone starts at 60, 65 or 68. The report cautions that this is a plan-level result. For the additional CPP the calculated factors (0.4% and 0.5%) are below the legislated ones, meaning the legislated factors are, by that calculation, more generous to deferrers than cost-neutral. [S4]
- **Observed behaviour (primary):** early take-up is falling and late take-up rising. Age-60 take-up in 2024 was 21.7% (men) and 23.3% (women); the report assumes 32% at 65 and 10% at 70 from 2030, for an average take-up age of 64.3. Age-70 take-up was 2% (men) and 1% (women) in 2018 and above 7% for both by 2024, partly because of automatic enrolment at 70 enacted in 2019. [S4]
- **National Institute on Ageing with FP Canada Research Foundation, 2020 (institutional research):** concludes most people in reasonable health who can afford to should defer; widely reported as finding that an average recipient who starts at 60 instead of 70 forgoes more than $100,000 of lifetime income in current dollars. **The $100,000 figure rests on press coverage and a search summary, not on the paper itself, in this draft.** [S5]
- **Canadian Institute of Actuaries and Society of Actuaries, 2020 (institutional research):** "The CPP Take-Up Decision: Risks and Opportunities". **Not yet read; see caveats.** [S6]
- **FP Canada Projection Assumption Guidelines:** **not yet read; see caveats.**

## 3. Interactions

### 3.1 The OAS recovery tax

Confirmed on the page dated 2026-09-29: [S2]

| Income year | Recovery period | Recovery starts at net income of | OAS fully recovered at (65 to 74) | (75 and over) |
|---|---|---|---|---|
| 2024 | July 2025 to June 2026 | $90,997 | $148,451 | $154,196 |
| 2025 | July 2026 to June 2027 | $93,454 | $152,062 | $157,923 |
| 2026 | July 2027 to June 2028 | $95,323 | $155,320 | $161,320 |

- The repayment is 15% of the individual's annual net world income above the threshold, deducted from the following July-to-June OAS payments.
- The page notes the upper thresholds for the current tax year are estimates from January to September and final from October.

What this means for comparing strategies:

- Between the two thresholds, each extra dollar of net income costs the normal income tax plus 15 cents of OAS. It behaves like an extra tax bracket that exists only for people receiving OAS.
- It is measured **per person**, so moving income between partners (3.2) can avoid it without changing household income.
- Income that is not in net income (TFSA withdrawals, return of capital from non-registered savings) does not count. **[not yet sourced]**
- A deferred OAS pension is larger, so the upper threshold is higher for a deferrer; and a person whose income would cause full recovery at 65 loses nothing by deferring. **[reasoning; not yet sourced]**
- The time lag matters: a one-off income spike (a property sale gain, a large RRSP withdrawal) reduces OAS in the following July-to-June period.

### 3.2 Pension income splitting

**[not yet sourced]** The CRA allows a person to allocate up to half of "eligible pension income" to a spouse on the tax return. What counts depends on age; in outline, RRIF withdrawals count from 65, and plain RRSP withdrawals do not. CPP is not eligible pension income but has its own mechanism, **pension sharing**, in which a couple applies to share their CPP retirement pensions for the years they lived together; sharing ends on separation, divorce or death. [S4]

Why it matters for comparing strategies:

- Splitting lets a couple equalise taxable income, which doubles the room in each low bracket and can keep both under the OAS recovery threshold.
- Because RRIF income becomes splittable only at 65, an early RRSP drawdown before 65 is taxed entirely in the owner's hands. Whose RRSP is drawn first then matters.
- The household's tax calculation becomes an optimisation: each year the split fraction (0 to 50%) is itself a choice.

### 3.3 The survivor case

What the sources confirm for CPP: [S4]

- A surviving spouse or common-law partner aged 65 or over is entitled to 60% of the deceased contributor's retirement pension, calculated **with no actuarial adjustment**: the deceased's early-start reduction or late-start increase is ignored.
- When the survivor also has their own retirement pension, the base-CPP combined rule pays the larger earnings-related amount plus 60% of the smaller, and limits the total to the maximum retirement pension at 65. The additional-CPP portion is not subject to that limit.
- The maximum survivor's pension for a new survivor aged 65 or over in January 2025 was $859.80 a month ($832.25 base plus $27.55 additional).
- CPP pension sharing ends at death.

Implications:

- Two partners who each have a large CPP pension get little or no survivor's pension, because the survivor is already at or near the cap. The household loses most of one CPP pension at the first death.
- Deferring CPP raises income only while the deferrer is alive. For a couple, the relevant longevity is the deferrer's own, not the longer-lived partner's.
- **[not yet sourced]** OAS stops at death with no survivor continuation; the survivor files tax as a single person (no income splitting, one set of brackets and credits, one OAS recovery threshold) while typically inheriting the deceased's RRSP/RRIF by tax-deferred rollover, so the survivor's RRIF minimums and taxable income can rise even as household income falls. The remaining RRSP/RRIF balance is taxed as income at the second death.

A projection therefore needs, per scenario, an assumed death age for each person, the survivor benefit rules above, the account rollover, and single-filer tax from the following year.

## 4. Comparing fairly: outcome measures

**[not yet sourced]** No source read so far prescribes a measure. The measures in common use, and what each favours by construction:

| Measure | What it is | Tends to favour | Blind spot |
|---|---|---|---|
| **Lifetime tax** | Total income tax plus OAS recovery tax over the projection, including tax at death | Smoothing income across years and partners; early RRSP drawdown; bracket filling | Ignores when tax is paid unless discounted; a strategy can lower lifetime tax yet leave the household poorer |
| **Sustainable spending** | The highest constant, inflation-adjusted, after-tax spending the plan supports to the planning horizon | Deferring CPP and OAS, since guaranteed indexed income lasts to any horizon | Sensitive to the horizon chosen; says nothing about what is left |
| **After-tax estate** | What heirs receive at an assumed death age, after tax on the final returns | Early benefit start when the assumed death age is early; TFSA last; non-registered first if death is early | Depends heavily on the death age; an early age rewards starting benefits early, a late age rewards deferral |
| **Depletion age / probability of success** | The age savings run out, or the share of simulated return paths in which they do not | Deferral and lower spending | Needs a return model; binary outcomes hide the size of a shortfall |

Points that keep a comparison honest:

- Compare scenarios at **equal after-tax spending**, then look at estate and tax; or at equal estate, then look at spending. Letting both float makes results incomparable.
- Report in **real dollars**. Nominal lifetime totals overweight late years.
- Include **tax at death** in both lifetime tax and estate, or strategies that defer tax to the estate look free.
- Show the estate at **several ages** (for example an early, a median and a late death) and for **each order of death**.
- Index brackets, credits and thresholds; otherwise every scenario drifts into higher brackets and late-heavy strategies look worse than they are.

## 5. Materiality

**[partly sourced]** What the sources read so far support:

- **Large: CPP benefit timing.** The spread between the earliest and latest start is a factor of about 2.2 on an inflation-indexed lifetime income, before the contributory-period effect. [S1][S4] For a pension near the 2025 maximum ($1,387.08 a month at 65), that is roughly $890 a month at 60 versus $1,970 at 70 in 2025 dollars (arithmetic from the factors; illustrative).
- **Medium: OAS benefit timing.** At most a 36% increase, on a smaller pension, with no survivor effect either way. [S3]
- **Large for some, nil for others: the OAS recovery tax.** It only matters when one person's net income approaches $95,323 (2026). Households well under it can ignore it; households near it can gain or lose up to a full OAS pension per person. [S2]
- **Large: the survivor case.** The first death removes one OAS pension and most or all of one CPP pension while tax moves to single-filer rules. [S4]
- **Drawdown order: size not yet established from a primary source.** The usual claim is that order matters less than benefit timing and spending level for modest savings, and more as RRSP balances grow relative to bracket thresholds. **[not yet sourced]**

## What a year-by-year projection needs, in one list

To compare these strategies and timings, the projection must carry, for each person and each year:

1. Balances for RRSP/RRIF, TFSA and non-registered accounts, plus the non-registered adjusted cost base and TFSA room.
2. CPP and OAS amounts as a function of start month, with CPP expressed so the contributory-period effect of early retirement is not double counted.
3. A full personal tax calculation (federal and BC brackets, the main age-related credits) on each person's own income, after an explicit pension-income-splitting step and optional CPP sharing.
4. The OAS recovery tax per person, with its one-year lag.
5. RRIF minimum withdrawals from the conversion age.
6. A drawdown strategy expressed as a rule the engine can run each year, with a rule for surplus cash.
7. Death ages per person, survivor benefits, spousal rollover of accounts, single-filer tax afterwards, and tax on the final return.
8. Outcome measures computed the same way for every scenario: after-tax spending, lifetime tax including death, and after-tax estate at chosen ages, all in real dollars.

## Open questions and caveats

1. **The 2020 National Institute on Ageing paper could not be opened** (the host refused the connection). The "more than $100,000" lifetime figure and "fewer than 1% defer to 70" rest on press coverage and search summaries. The executive-summary quotation is from the author's own April 2021 handout. The "fewer than 1%" figure is also dated: the Chief Actuary reports over 7% starting at 70 in 2024. [S4][S5]
2. **The Canadian Institute of Actuaries / Society of Actuaries 2020 paper has not been read.** Its conclusions are not stated here. [S6]
3. **FP Canada's Projection Assumption Guidelines have not been read.** They are the planning profession's standard for return, inflation and longevity assumptions and bear on break-even and horizon choices.
4. **Drawdown strategies: no primary or peer-reviewed source read yet** for the reasoning in section 1 or for how much order matters. Section 1 is the commonly given reasoning only.
5. **Pension income splitting, RRIF minimums, TFSA and non-registered tax treatment, and tax at death are not yet sourced** to the CRA.
6. **OAS specifics not yet sourced:** no survivor continuation, the 10% increase at 75, which income counts toward the recovery tax, and how deferral changes the upper threshold.
7. **Outcome measures are not standardised** in any source read so far; section 4 is analysis, not a cited standard.
8. **"Actuarially appropriate" is a plan-level statement.** The Chief Actuary's factors hold the plan's contribution rate steady; they do not say deferral is neutral for a healthy individual, and the report says results vary with actual take-up patterns. [S4]
9. **Additional CPP factors may change.** The Chief Actuary specified lower factors for the additional CPP than the legislated ones; ministers "may make recommendations" on changing them. No change is in law as of the report. A projection should treat the factors as yearly rule data. [S4]
10. **Life expectancy figures are population averages** for the CPP-covered population and include assumed future improvement; they are not a planning horizon. [S4]
11. **Tax-rate figures are out of scope here** and belong to the tax research ticket; this primer names thresholds only where a strategy depends on them.

## Sources

Primary:

- **[S1]** Government of Canada, "When to start your retirement pension" (CPP). Page dated 2026-10-02. https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-benefit/when-start.html
- **[S2]** Government of Canada, "Old Age Security pension recovery tax". Page dated 2026-09-29. https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html
- **[S3]** Government of Canada, "When to start your Old Age Security pension". Page dated 2026-10-02. https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/when-start.html
- **[S4]** Office of the Chief Actuary, "Actuarial Report (32nd) on the Canada Pension Plan (Revised version)", as at 31 December 2024; revised version tabled 27 May 2026. Sections 4.2.2 and 4.4.1, Appendix A (plan provisions), Appendix B.7.4, Appendix F (adjustment factors). https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version

Institutional research:

- **[S5]** National Institute on Ageing with FP Canada Research Foundation, "Get the Most from the Canada & Quebec Pension Plans by Delaying Benefits" (December 2020). Paper (not retrievable for this draft): https://www.niageing.ca/s/FINAL-NIA_GettheMostfromtheCanadaQuebecPensionPlansbyDelayingBenefits.pdf . Presentation handout (April 2021, read): https://static1.squarespace.com/static/5c2fa7b03917eed9b5a436d8/t/6091a8606ef6d45398f8f909/1620158561382/REVISED.PensionDelayHandout.WorkingLinks.MAY4.pdf
- **[S6]** Canadian Institute of Actuaries and Society of Actuaries, "The CPP Take-Up Decision: Risks and Opportunities" (July 2020). Not yet read. https://www.soa.org/resources/research-reports/2020/cpp-take-up-decision

# CPP and OAS: amounts, timing and stopping work early

Research primer for issue #3, part of the map in issue #1.
Figures are for **2026** unless a row says otherwise, checked on 2026-11-12. Every household, person and amount in an example is fictional.

## Findings

1. **The CPP retirement pension has two parts.** The *base* part is 25% of the person's average earnings up to the yearly maximum. That average runs from age 18 to the pension start, and the lowest 17% of months are dropped first (8 years for a start at 65). The *enhancement* adds 8.33% of earnings up to the same maximum, plus 33.33% of earnings in a second band above it. Each enhanced part is summed over at most 40 years since 2019 (2024 for the second band) and always divided by 40 years, with no drop-out. The 2026 maximum at 65 is $1,507.65 a month. The average for new pensioners at 65 was $858.34 in July 2026.
2. **Start age scales the whole pension, both parts.** It falls 0.6% for each month before 65 (−36% at 60) and rises 0.7% for each month after 65 (+42% at 70), with no gain past 70. The Chief Actuary's 32nd report calculated lower fair factors for the enhanced part (0.4% and 0.5% a month). Nothing has changed in law: the 2026 CPP bill changed only the contribution rate.
3. **Zero-earning years before the pension starts lower the base part once the drop-out is used up.** The drop-out is shared with any other low years, such as years in school. Years after 65 are dropped separately, so waiting from 65 to 70 costs nothing in the average. In the fictional example below, stopping work at 55 cuts the age-65 pension by 21% compared with working to 65. For that person, waiting from 60 to 65 raises the payment by 43%, not the headline 56% (1 ÷ 0.64).
4. **Years without earnings do not dilute the enhanced part.** The divisor is fixed at 40 years, so each year of contributions since 2019 adds 1/40 of the full enhancement, and a year with no earnings adds nothing. People who retire in the 2030s get only part of the enhancement.
5. **Working while receiving CPP buys a post-retirement benefit (PRB).** Contributions are compulsory before 65 and optional from 65 to 70. Each year of contributions adds a separate, indexed, lifelong top-up from the next January, worth at most $54.69 a month for a 65-year-old in 2026.
6. **Spouses can share CPP pensions once both are at least 60.** If both contributed, both pensions must be in pay; if only one did, the other must be 60 or over. Each pension is split in proportion to the months lived together, and the couple's total does not change. This is the only way to split CPP for tax, because CPP and OAS do not count as "pension income" under the Income Tax Act.
7. **OAS starts at 65.** A full pension needs 40 years of residence in Canada after age 18. A partial pension pays 1/40 for each full year, with a 10-year minimum. Deferring adds 0.6% a month up to age 70 (+36%), and the pension rises 10% from the month after the 75th birthday. From October to December 2026 the maximum is $762.50 a month at 65 to 74 and $838.75 at 75 and over. Amounts are indexed to the CPI every quarter and never fall.
8. **The OAS recovery tax takes 15% of net income above a threshold, up to the whole OAS.** The threshold is $93,454 for 2025 income and $95,323 for 2026 income (Service Canada's estimate). The tax is settled on each year's return. Service Canada also withholds it from July-to-June payments, based on the income year before. One lumpy income year therefore triggers the tax and a year of extra withholding.
9. **GIS and the Allowance matter only for a household whose retirement income is low.** The Guaranteed Income Supplement (GIS) is paid only to someone already receiving OAS, so deferring OAS also defers GIS. The test uses the previous calendar year's income and excludes OAS. In late 2026 a single person needs income under $23,112. The Allowance helps a 60-to-64-year-old whose spouse receives GIS.
10. **For engine data:** CPP amounts and the earnings ceilings change each January. OAS and GIS amounts change each quarter. OAS recovery thresholds belong to an income year, while withholding and the GIS income test follow the previous year. Already announced for 2027:
    - earnings ceiling of $76,700;
    - upper earnings ceiling of $87,400;
    - base contribution rate cut to 4.75% each for employee and employer (9.5% combined), under Bill C-30.

    Not yet published: the January 2027 CPP indexation and the January-to-March 2027 OAS amounts.

## CPP retirement pension

The Canada Pension Plan (CPP) is a contributory, earnings-related public pension for everyone who works in Canada outside Quebec. The Quebec Pension Plan, which Retraite Québec runs, is out of scope here. The rules are in the [Canada Pension Plan Act](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html) (consolidated to 2026-10-19) and the [CPP Regulations](https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._385/FullText.html). The Office of the Chief Actuary (OCA) gives a readable summary in Appendix A of its [32nd Actuarial Report (revised)](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version).

### Terms

- **YMPE (Year's Maximum Pensionable Earnings):** the yearly earnings ceiling for the base part and the first enhanced band. It is $74,600 for 2026 and $76,700 for 2027 ([CRA rates page](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html)). It grows with average weekly wages, measured over the 12 months to 30 June of the year before, and is rounded down to $100. It never falls ([CPP Act s.18](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html)).
- **YAMPE (Year's Additional Maximum Pensionable Earnings):** the upper ceiling for the second enhanced band, set at 1.14 × YMPE from 2025 and rounded down to $100 (s.18.1). It is $85,000 for 2026 and $87,400 for 2027 ([CRA CPP2 page](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html)).
- **YBE (Year's Basic Exemption):** the first $3,500 of earnings, on which no contributions are due. It has been fixed since 1998 (s.20). A year with earnings at or below the YBE counts as zero (s.53).
- **Contributory period:** the months from age 18 to the month before the pension starts, or to the month before age 70 if that comes first (s.49).
- **MPEA (Maximum Pensionable Earnings Average):** the average of the YMPE for the year the pension starts and the four years before (s.2). It is the "wage index" that the pension formula is scaled by. **2026 MPEA: $69,180**, computed from the CRA YMPE table (2022 to 2026).
- **Base CPP and additional CPP:** the law's names for the original plan and the enhancement phased in from 2019. canada.ca calls them the "base" and "enhanced" components ([amount page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html)).

### How the base part is calculated

[CPP Act s.46(1)(a)](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html) sets the base part at **25% of average monthly pensionable earnings**. The steps:

1. **Earnings per year.** Each year's pensionable earnings are the person's employment and self-employment earnings, capped at the YMPE (s.53). In practice that makes each year a ratio, *earnings ÷ YMPE*, between 0 and 1.
2. **Revaluation to the start year.** Each month's earnings are multiplied by *MPEA (start year) ÷ YMPE (that year)* (s.51). A year at the ceiling in 1995 is therefore worth the same as a year at the ceiling in 2025. Past earnings are revalued by **wages**, not prices, up to the year the pension starts.
3. **Average over the contributory period** (s.48(1)), after these months are removed:
   - **Child-rearing drop-out:** months with a child under 7 in which earnings were below the person's average (s.48(2), s.49(d)).
   - **Over-65 drop-out:** if the pension starts after 65, the months after 65 can replace the same number of the lowest months (s.48(3)). Delaying past 65 therefore never adds zero years to the average.
   - **General drop-out:** **17%** of the remaining months, rounded up to a whole month, taken from the lowest-earning months, while leaving at least 120 months (s.48(4)). For a start at 65 this is 96 of 564 months, which is 8 years. For a start at 60 it is 86 of 504 months, about 7.2 years. The percentage is set by the year the pension starts and has been 17% since 2014.
   - **Disability:** months on a CPP disability pension are excluded entirely (s.49(c)).
4. **Base part** = 25% × (MPEA ÷ 12) × (average ratio after drop-outs). The 2026 maximum for the base part alone is 25% × $69,180 ÷ 12 = **$1,441.25** a month.

### How the enhancement is calculated

[CPP Act s.46(1)(b) and (c), s.48.1 and s.48.2](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html):

- **First additional part:** 8.33% of *first additional monthly pensionable earnings*. These are earnings up to the YMPE since 2019, revalued as above, and either all of them or the highest 480 months, divided by **480** (40 years) whatever the person's history (s.48.1).
- **Second additional part:** 33.33% of *second additional monthly pensionable earnings*. These are earnings between the YMPE and the YAMPE since 2024, also summed and divided by 480 (s.48.2, s.53.2).
- **Phase-in:** first additional earnings count at 15%, 30%, 50% and 75% for 2019, 2020, 2021 and 2022, and in full from 2023 (s.51(1.1)). The YAMPE was 1.07 × YMPE in 2024 and 1.14 × YMPE from 2025 (s.18.1).
- **No drop-out, but no dilution either.** The OCA puts it plainly: "Unlike the base CPP, there are no drop-out provisions for the additional Plan." There are *drop-ins* that credit imputed earnings for disability and for child-rearing periods from 2019 ([32nd report, Appendix A.5.2.2](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)). Because the divisor is fixed at 480, each full year of contributions accrues 1/40 of the full enhancement and an empty year accrues nothing.
- The OCA projects the full enhancement, reached after 40 years of contributions at or above the YAMPE, at $720 a month in 2025 wage-adjusted dollars. That is 52% more than the base maximum ([32nd report, Table 34](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)).

### Check: rebuilding the 2026 maximum

These rules reproduce the published 2026 maximum, which makes a good engine test. Take a person who earned at least the YAMPE every year and starts at 65 in January 2026. The contributory period ends in December 2025.

| Part | Calculation | Monthly |
|---|---|---|
| Base | 25% × 69,180 ÷ 12 | $1,441.25 |
| First additional | 8.33% × 5,765 × (0.15 + 0.30 + 0.50 + 0.75 + 1 + 1 + 1) ÷ 40 | $56.43 |
| Second additional | 33.33% × 5,765 × (4,700 ÷ 68,500 + 9,900 ÷ 71,300) ÷ 40 | $9.97 |
| **Total** | | **$1,507.65** |

Service Canada publishes **$1,507.65** ([payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html)), and the calculation above gives $1,507.64 before the last cent is rounded. The same steps with the published 2027 YMPE give an MPEA of $71,540 and a **computed** 2027 maximum at 65 of about **$1,578**. That figure is not published, and Service Canada's own will appear in January 2027.

### Start age: 60 to 70

- A pension can start at any month from age 60 to 70 ([CPP Act s.44(1)(a)](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html); [when to start](https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html)). There has been no work-cessation test since 2012 ([32nd report A.5.1](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)).
- **Adjustment factor** ([CPP Regulations s.78.3 and s.78.4](https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._385/FullText.html)): **1 − 0.006 × months before 65** (at most 60 months, so 0.64 at 60), or **1 + 0.007 × months after 65** (at most 60 months, so 1.42 at 70). The factor applies to the whole pension, base and enhanced alike, and is fixed for life. canada.ca: "There's no benefit to wait after age 70" ([when to start](https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html)).
- **Illustration** (simple products of the 2026 maximum, not published figures): 0.64 × $1,507.65 = $964.90 at 60, and 1.42 × $1,507.65 = $2,140.86 at 70.
- **Factors for the enhanced part.** The Chief Actuary must specify actuarially fair factors in every third report. The 32nd report (as at 31 December 2024) found 0.6% and 0.7% for the base part, which matches the law. For the enhanced part it found **0.4% a month before 65 and 0.5% a month after 65**, "20 basis points lower than the current legislated adjustment factors" ([32nd report, sections 6.1 and Appendix F](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)). Changing them needs regulations with the consent of two-thirds of the provinces (s.46(7) and (8)). The 33rd report covers Bill C-30, the 2026 CPP bill, and says "All other provisions of the Canada Pension Plan remain unchanged" ([33rd report](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/33rd-actuarial-report-supplementing-revised-32nd-actuarial-report-canada-pension-plan)). The legislated 0.6% and 0.7% still apply to both parts.
- **Waiting also earns wage growth.** Until the pension starts, past earnings are revalued by the MPEA, which follows wages. After it starts, the pension follows prices (s.45(2)). The OCA assumes real wage growth of 0.8% a year ([32nd report, Table 3](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)). A five-year delay therefore gains roughly 4% in real terms beyond the 0.7% a month. A projection that holds benefit figures in today's dollars hides this.

### Zero- and low-earning years: a worked example

**This example is fictional.** *Person A* turns 18 on 1 January 1994. They study until 21, earning 25% of the YMPE, then earn at or above the earnings ceilings every year from 1998 (age 22): the YMPE, and from 2024 the YAMPE. The table compares when they stop working and when they start CPP. All amounts are monthly, in **2026 wage-level dollars** (the 2026 MPEA): every year's earnings are stated as a multiple of the YMPE, so the real result scales with the MPEA of the year the pension starts.

| Scenario | Zero years before CPP start | Base | First add. | Second add. | Before age factor | Factor | **Monthly payment** | vs. row 1 |
|---|---|---|---|---|---|---|---|---|
| 1. Works to 65, CPP at 65 | 0 | 1,441 | 237 | 111 | 1,789 | 1.00 | **1,789** | 100% |
| 2. Stops at 55, CPP at 65 | 10 | 1,256 | 116 | 44 | 1,416 | 1.00 | **1,416** | 79% |
| 3. Stops at 55, CPP at 60 | 5 | 1,384 | 116 | 44 | 1,544 | 0.64 | **988** | 55% |
| 4. Stops at 55, CPP at 70 | 10 (+5 after 65, dropped) | 1,256 | 116 | 44 | 1,416 | 1.42 | **2,011** | 112% |
| 5. Earns half the YMPE from 55 to 60, then stops; CPP at 65 | 5 | 1,321 | 146 | 44 | 1,511 | 1.00 | **1,511** | 84% |
| 6. Stops at 60, CPP at 60 | 0 | 1,441 | 176 | 77 | 1,695 | 0.64 | **1,085** | 61% |
| 7. Stops at 60, CPP at 65 | 5 | 1,414 | 176 | 77 | 1,667 | 1.00 | **1,667** | 93% |

What the example shows:

- **The drop-out is shared with early-career years.** Row 2 has 4 student years and 10 zero years, 14 low years against 8 that can be dropped. Six zero years stay in the average, which falls to 0.87 and costs 13% of the base part.
- **Waiting from 60 to 65 is worth less to an early retiree.** For someone with no zero years the headline gain is 1 ÷ 0.64 = +56%. Person A gains **+43%** if they stop at 55 (row 3 to row 2) and +54% if they stop at 60 (row 6 to row 7). The pension at 60 averages over a shorter period, 42 years minus a 7.2-year drop-out, which holds only 5 zero years.
- **Waiting from 65 to 70 keeps the full +42%** (row 2 to row 4), because the over-65 drop-out removes the years after 65.
- **The enhanced parts simply stop growing.** They do not shrink. Rows 2 to 4 keep the 12 years accrued from 2019 to 2030, phase-in included.
- **Phasing down earns back part of the gap.** In row 5, five years at half the YMPE recover about 5 points of the 21-point gap between rows 1 and 2.

How the example was calculated:

- It counts whole calendar years, but takes drop-outs in months with rounding up, as the Act does. The Act works in months: the period starts the month after the 18th birthday, and the factor depends on the exact start month.
- YAMPE ÷ YMPE is set at 1.14 for years after 2027.
- It leaves out the wage-versus-price effect described above, child-rearing drop-outs and any PRB.
- The calculation script is not in the repo. The method is the one used for the maximum check, which reproduces the published figure.

### Post-retirement benefit

- **Contributions.** Someone under 65 who works while receiving CPP must keep contributing, and so must their employer. From 65 to 70 they may elect to stop. No one contributes after 70 ([32nd report A.5.1](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version); [amount page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html)).
- **Formula.** Each year of contributions produces a separate post-retirement benefit (PRB), paid from 1 January of the next year ([CPP Act s.60(1.1)](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html)). Under [s.59.1](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html) it is (that year's earnings ÷ YMPE) × 0.625% × MPEA × the age adjustment factor ÷ 12, plus 0.208% and 0.833% for the two enhanced bands. The base rate is 1/40 of the 25% base rate. The factor is the CPP start-age factor for the person's age on 1 January of the PRB year.
- **2026 maximum** at 65 is **$54.69** a month, and the average for new beneficiaries in July 2026 was $26.25 ([payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html)). The formula reproduces the maximum: (0.00625 + 0.00208 + 0.00833 × 0.1389) × 69,180 ÷ 12 = $54.69.
- **Why it matters.** In a phased retirement where CPP starts early and work continues, each working year adds a small, indexed, lifelong top-up. It does not change the main pension. Contributions while under 65 are compulsory, so they are a cost the engine should deduct.

### Pension sharing between spouses

[CPP Act s.65.1](https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html); plain-language page: [sharing your CPP](https://www.canada.ca/en/services/benefits/publicpensions/cpp/share-cpp.html) (page dated 2025-06-18).

- **Eligibility.** Spouses or common-law partners must be living together. If both contributed, the assignment covers both pensions, so both must be in pay (s.65.1(6)). If only one ever contributed, the other must be at least 60 (s.65.1(7)). The canada.ca page states it more loosely: one partner must be receiving, or have applied for, a retirement pension. It sets no age, and the Act is the stricter reading.
- **Mechanics.** Each pension is assigned to the partner in portions. The portion is 50% × (months living together ÷ months in the *joint contributory period*). The joint contributory period starts when the older partner turned 18 and ends when the later partner's contributory period ends. The base and each enhanced part use their own joint periods (s.65.1(8) and (9)).
- **Effect.** A couple who lived together for the whole joint period ends up with roughly equal CPP incomes, and the household total is unchanged. Sharing stops on either partner's death, on divorce, 12 months after separation, or when both ask to cancel it (s.65.1(11)).
- **Why it matters.** Sharing changes each partner's taxable income, and so their tax and OAS recovery tax, without changing household income. canada.ca: "The combined total amount of the 2 pensions stays the same", and sharing "is not the same as" the CRA's pension income splitting. CPP and OAS are excluded from "pension income" ([Income Tax Act s.118(8)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html)), so the tax-return pension-splitting election cannot move them. Sharing is the only route.

### CPP figures, 2026 and 2027

| Figure | 2026 | 2027 | Source |
|---|---|---|---|
| YMPE | $74,600 | $76,700 | [CRA](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html) |
| YAMPE | $85,000 | $87,400 | [CRA CPP2](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html) |
| Basic exemption | $3,500 | $3,500 | CRA |
| Employee rate (base + first additional) | 5.95% | **5.75%** | CRA; [33rd report](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/33rd-actuarial-report-supplementing-revised-32nd-actuarial-report-canada-pension-plan) |
| Employee rate, second band (CPP2) | 4% | 4% | CRA CPP2 |
| Max pension at 65 | $1,507.65 (Jan 2026) | not yet published (computed ≈ $1,578) | [payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html) |
| Average for new pensioners at 65 | $858.34 (July 2026) | n/a | payment amounts |
| Max PRB at 65 | $54.69 | not yet published | payment amounts |
| Indexation of pensions in pay | +2.0% (Jan 2026) | not yet published | [CPI page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/receive-benefits/consumer-price-index.html) |

The 2027 rate cut lowers the base contribution rate from 9.9% to 9.5% combined (4.75% each). It was made by Division 5 of Part 3 of [Bill C-30, the *Spring Economic Update 2026 Implementation Act*](https://www.parl.ca/legisinfo/en/bill/45-1/c-30), which received Royal Assent on 18 June 2026 (S.C. 2026, c. 22). The OCA confirms that benefits are unchanged ([33rd report](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/33rd-actuarial-report-supplementing-revised-32nd-actuarial-report-canada-pension-plan)). The cut changes take-home pay while working, not the pension.

## OAS

Old Age Security (OAS) is a residence-based, non-contributory pension paid from general revenue. The rules are in the [Old Age Security Act](https://laws-lois.justice.gc.ca/eng/acts/o-9/FullText.html) (consolidated to 2026-10-19).

### Residence eligibility

- **Full pension:** age 65 or over and **40 years of residence in Canada after age 18** (OAS Act s.3(1)(c)). A transitional route (s.3(1)(b)) applies only to people who were at least 25 on 1 July 1977.
- **Partial pension:** at least 10 years of residence after 18 (s.3(2)), paying **years ÷ 40** of the full amount. Years are rounded down to whole years (s.3(3) and (4)). If the person has fewer than 20 years, they must be resident in Canada when the application is approved. A partial pension never rises for residence after approval (s.3(5)).
- Residence must be legal (s.4). Payment stops after six months outside Canada unless the person had 20 years of residence after 18 when they left (s.9).
- **Why it matters:** a partner who arrived in Canada as an adult gets a partial OAS. Deferring can add residence years (see below).

### Amount and indexation

| OAS, October to December 2026 | Maximum monthly | Income at which OAS is fully recovered (2025 income) |
|---|---|---|
| Age 65 to 74 | **$762.50** | $152,062 |
| Age 75 and over | **$838.75** | $157,923 |

Source: [OAS payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html); the same figures appear on [benefit amount](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/benefit-amount.html).

- **Quarterly indexation.** Amounts are recalculated in January, April, July and October from the CPI. They never fall: after a CPI drop they stay flat until the CPI recovers (OAS Act s.7(2) to (4)).
- **Why it matters.** The engine needs a quarterly series for history, and either four quarters or an annual approximation for the future. Annual OAS is the sum of 12 monthly amounts across four quarters.
- The January-to-March 2027 amounts were not published at the time of writing.

### Deferral

- A person can defer OAS for up to 60 months past the month they qualify, usually 65. The pension rises **0.6% for each month**, so +36% at 70, with no increase after the month they turn 70 (OAS Act s.7.1(1) and (4)).
- For someone short of 40 years, the Act pays the greatest of three amounts (s.7.1(3)):
  - the full pension with deferral, if qualified;
  - the partial pension as at first qualification, plus deferral;
  - the partial pension recalculated with the extra residence years at approval.

  So deferral can add years of residence, or the 0.6% a month, whichever pays more.
- There is no reduced OAS before 65.
- Deferring OAS also defers GIS, because GIS is payable only to an OAS pensioner (s.11(1)).

### The increase at 75

From July 2022, the pension rises **10%** from the month after the 75th birthday. The increase applies to the deferred amount and to partial pensions as well (OAS Act s.7(5), s.7.1(5) and (6)). It does not change GIS ([benefit amount](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/benefit-amount.html)).

### Recovery tax ("clawback")

The rule is in [Income Tax Act Part I.2, s.180.2](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-180.2.html):

- **Tax.** For each tax year the tax is the lesser of the OAS received and **15% of "adjusted income" above the threshold**. Adjusted income is net income with a few adjustments. The statute's base figure, $50,000, is indexed annually by the CPI under [s.117.1](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html), which covers Part I.2 amounts.
- **Withholding.** Service Canada withholds the expected tax from each OAS payment. For January to June the estimate uses income of the *second* preceding year, and for July to December the preceding year (s.180.2(1) "base taxation year", s.180.2(3) and (4)). The final amount is reconciled on the year's return.

| Recovery period (withholding) | Income year | Minimum threshold | Full recovery, 65 to 74 | Full recovery, 75+ |
|---|---|---|---|---|
| July 2025 to June 2026 | 2024 | $90,997 | $148,451 | $154,196 |
| July 2026 to June 2027 | 2025 | $93,454 | $152,062 | $157,923 |
| July 2027 to June 2028 | 2026 | $95,323 (estimate) | $155,320 (estimate) | $161,320 (estimate) |

Source: [OAS recovery tax](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html). The page footnotes the newest row as estimates until October to December of the income year.

**Why it matters:**

- The threshold is per person. CPP sharing and the household's drawdown strategy both move income between partners.
- A one-off income spike pushes up that year's net income, for example a downsizing gain, a large RRSP or RRIF withdrawal, or an employer-equity sale. It triggers recovery tax for that year, and also a year of higher withholding from the following July. The withholding is refunded on the next return if income falls back.
- Deferring OAS makes the pension larger but leaves the threshold where it is.

## GIS and the Allowance

| October to December 2026 | Maximum monthly | Annual income limit |
|---|---|---|
| GIS, single, widowed or divorced | $1,138.90 | under $23,112 |
| GIS, spouse receives full OAS | $685.56 | under $30,528 (couple combined) |
| GIS, spouse receives the Allowance | $685.56 | under $42,768 (couple combined) |
| GIS, spouse receives neither | $1,138.90 | under $55,392 (couple combined) |
| Allowance (age 60 to 64, spouse receives GIS and OAS) | $1,448.06 | under $42,768 (couple combined) |
| Allowance for the Survivor (age 60 to 64) | $1,726.18 | under $31,152 |

Source: [OAS payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html).

- **Rules.** The **Guaranteed Income Supplement (GIS)** is an income-tested top-up paid only to OAS pensioners (OAS Act s.11). The **Allowance** is paid to a 60-to-64-year-old spouse or common-law partner of a GIS recipient (s.19). The **Allowance for the Survivor** goes to a widowed person aged 60 to 64.
- **Income test.** Income is the previous calendar year's income, excluding OAS and GIS. The first $5,000 of employment or self-employment income is exempt, plus half of the next $10,000 (OAS Act definitions, as amended for months after June 2020). Amounts are recalculated each July on the previous year's income, and indexed quarterly ([payments page](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html)).
- **When they could matter.** Only if the household's *taxable* income in a retirement year falls under these limits. An example is a partner with a small CPP whose spending comes mostly from sources that are not taxable income, after registered accounts have been drawn down. One partner's GIS also brings in the other partner's income through the couple test. For a couple with full CPP and OAS and meaningful RRSP or RRIF income, GIS is likely zero. A single survivor with only CPP and OAS can still fall under the single limit. The engine could test for eligibility and flag it rather than model it in detail.

## Getting estimates

### What a household can get from the government

- **CPP Statement of Contributions**, through *My Service Canada Account* (MSCA), under "View my contributions" and "View my benefit estimates". A paper copy can be requested ([statement page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/statement-contributions.html)). It lists pensionable earnings and contributions **year by year from age 18**. Codes flag special years, such as maximum earnings, earnings below the exemption, self-employment, PRB contributions and credit splits. The page lists codes such as M, B, P and S without a one-to-one key in the summary read here. Together with the year-by-year earnings it is the exact input the formulas above need, and it gives the person's estimate of the pension.
- **Canadian Retirement Income Calculator (CRIC).** A Service Canada web tool that estimates CPP and OAS alongside savings. It asks the user to gather their Statement of Contributions and residence history, and lets them change the CPP start date. Each partner must run it separately. It says "Do not use the results for financial planning" ([CRIC page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html)). Its FAQ says the CPP module leaves out the child-rearing provision ([CRIC FAQ](https://srv111.services.gc.ca/cpp/FAQ)).
- **OAS** needs no estimate beyond the count of residence years after 18. The amount follows from the current maximum.
- No official calculator computes CPP from an arbitrary earnings history for a fictional person (sibling lead from #7, not re-verified here).

### Approximating when the user knows only an age-65 estimate

**What the estimate assumes about future earnings could not be traced to a primary source.** It could assume earnings continue at the person's average until 65, or it could count only contributions to date. Secondary write-ups say the former. See the open questions. The options below run from most to least data entry.

1. **Enter the earnings history.** The user enters up to about 45 yearly figures from the statement. Years at the ceiling can be entered as "at maximum", and the engine applies the real formula. This handles any stop or phase-down pattern and both enhanced parts exactly. It costs the most data entry, but the statement holds every number needed.
2. **Summary inputs.** Collect, per partner:
   - the number of years at or above the YMPE;
   - the number of low or zero years so far, such as study, time out of work or years with young children;
   - a typical ratio of earnings to YMPE for the other years;
   - earnings relative to the YMPE and YAMPE since 2019.

   The engine then runs the year-level formula. It is accurate to within a few percent for steady careers.
3. **Scale the age-65 estimate.** The base part and the enhanced part need separate treatment:

   - **Base part:** treat the base share of the estimate as a constant earnings ratio over the counted years, then rescale by how many of those years remain full. With *N* = contributory years to 65 (47 for a start at 65), *D* = drop-out years (8 at 65), *L* = low years already in the history (for example, years in school) and *Z* = zero years between stopping work and 65:

     base(stop) ≈ base(65 estimate) × (N − D − max(0, L + Z − D)) ÷ (N − D − max(0, L − D))

   - **Enhanced parts:** scale by years of accrual: enh(stop) ≈ enh(65 estimate) × (accrual years to the stop date) ÷ (accrual years to 65), with 2019 to 2022 weighted by the phase-in.
   - The user does not know the base and enhanced split. The engine can compute the enhanced part from earnings since 2019 and subtract it from the estimate.
   - **Check against Person A:** stopping at 55 gives 1,441 × 33/39 + 237 × 9.7/19.7 + 111 × 0.393 ≈ **1,381** a month, against the exact 1,416 (−2.5%). The error comes from ignoring the small value of the student years. Scaling the whole estimate by the base factor alone gives 1,514 (+7%), because it overstates the enhanced parts.
   - **Trade-off:** the least data entry, but it rests on the unconfirmed assumption behind the estimate. It also needs *L*: the starting age of the career is a cheap proxy.

Whichever option is chosen, the start-age factor, the PRB and the indexation rules apply on top in the same way.

## Indexation

| Figure | When it changes | Rule | Keyed to | Source |
|---|---|---|---|---|
| CPP pensions in pay (base, enhanced, PRB, other benefits) | Each January | × (Pension Index this year ÷ last year). The Pension Index is the CPI averaged over the 12 months to October of the year before. Never falls | Calendar year | CPP Act s.43, s.45(2); [CPI page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/receive-benefits/consumer-price-index.html) (+2.0% for 2026) |
| Past earnings at the pension start | At start | × MPEA (start year) ÷ YMPE (earning year): wage-based | Start year | CPP Act s.51 |
| YMPE | Each January | Average weekly wages, 12 months to 30 June of the year before; rounded down to $100; never falls | Calendar year | CPP Act s.18 |
| YAMPE | Each January | 1.14 × YMPE, rounded down to $100 | Calendar year | CPP Act s.18.1 |
| YBE | Fixed | $3,500 | n/a | CPP Act s.20 |
| CPP maximums published by Service Canada | Each January | Follow from the YMPE and MPEA for new pensions | Calendar year | [payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html) |
| OAS pension | Each quarter (Jan, Apr, Jul, Oct) | CPI ratio between two adjustment quarters; never falls | Payment quarter | OAS Act s.7(2) to (4) |
| GIS, Allowance | Amounts each quarter; income test each July | CPI; income test on the previous calendar year | Quarter; July-to-June period | [payments page](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html) |
| OAS recovery threshold | Each income year | CPI indexation of Part I.2 amounts | Income year; withholding July to June uses the year before | ITA s.180.2, s.117.1; [recovery tax](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html) |
| "Full recovery" income | Each income year | Threshold + (the year's total OAS ÷ 0.15). Derived from the 15% rule: the 2025 figures match an average OAS of about $732.60 a month at 65 to 74, and 10% more at 75+ | Income year | recovery tax page; ITA s.180.2 |

**For projections beyond published data:**

- The OCA's best-estimate assumptions are 2.0% a year price inflation from 2027 and 0.8% real growth in average earnings, and hence the YMPE ([32nd report, Table 1 and Table 3](https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version)).
- A pension's growth therefore splits at its start date. Before the start it effectively follows wages, through the YMPE and MPEA. After the start it follows prices.
- OAS follows prices throughout.

## Open questions and caveats

- **The assumption behind the MSCA age-65 estimate is unconfirmed.** The [statement page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/statement-contributions.html) and the [CRIC FAQ](https://srv111.services.gc.ca/cpp/FAQ) do not say whether the estimate assumes future earnings or only contributions to date. Secondary write-ups say it assumes earnings continue at the person's average to 65, but this primer could not trace that to a primary source. The owner can read the wording on their own estimate page. It decides how option 3 above should scale the estimate.
- **Monthly detail.** The worked example counts calendar years, and the law works in months. Three details are approximated: the contributory period starts after the 18th birthday month, the pension start month sets the factor, and the general drop-out is 17% of months rounded up. An engine aiming for exact parity with Service Canada should work in months.
- **The enhanced adjustment factors may change.** The OCA's 0.4% and 0.5% are a recommendation the federal and provincial ministers "may" act on in a triennial review. No change has been announced, and Bill C-30 left benefits alone. The factors will next be specified no later than the report as at 31 December 2033.
- **2027 figures not yet published at the time of writing:**
  - CPP indexation for January 2027, which depends on CPI to October 2026;
  - the 2027 CPP maximum, computed here at about $1,578 but not published;
  - OAS, GIS and Allowance amounts for January to March 2027.

  The 2026-income recovery thresholds are labelled estimates by Service Canada.
- **How pages were read.** canada.ca pages were read through a summarising fetch tool, not as raw HTML. Several figures were cross-checked:
  - the OAS maxima appear on two pages;
  - the CRA 2027 rate row is internally consistent, since 5.75% × $73,200 = $4,209.00;
  - the CPP maximum and PRB maximum were reproduced from the Act's formulas.

  Statute and regulation text was read in full from laws-lois.justice.gc.ca.
- **Sharing eligibility is worded differently in two places.** The [canada.ca sharing page](https://www.canada.ca/en/services/benefits/publicpensions/cpp/share-cpp.html) names no minimum age, while CPP Act s.65.1(6) and (7) imply both partners are at least 60. The primer follows the Act.
- **Out of scope here, relevant elsewhere:**
  - The CPP survivor's pension, the combined survivor-plus-retirement maximum ($1,531.56 at 65 in 2026) and the death benefit belong to the survivor case (CPP Act s.58; [payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html)).
  - The disability pension.
  - Credit splitting on separation (s.55.1).
  - Quebec Pension Plan years.
  - International social security agreements, which can count foreign residence toward OAS eligibility.
- **Not modelled in the example:** the child-rearing drop-out and drop-in. Dependants are out of scope for v1, but the drop-out can raise a parent's base CPP if their earnings fell while a child was under 7. The statement shows the earnings, but the drop-out is applied only when Service Canada calculates the pension.
- **Not traced to a primary source:** how the GIS treats withdrawals that are not taxable income. That belongs to the account-types research.

## Sources

Primary, read for this primer:

- Canada Pension Plan Act, R.S.C. 1985, c. C-8, consolidated to 2026-10-19: ss.2, 18, 18.1, 20, 43 to 53.2, 59.1, 60, 65.1. <https://laws-lois.justice.gc.ca/eng/acts/c-8/FullText.html>
- Canada Pension Plan Regulations, C.R.C., c. 385, ss.78.3 and 78.4 (adjustment factors). <https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._385/FullText.html>
- Old Age Security Act, R.S.C. 1985, c. O-9, consolidated to 2026-10-19: ss.3, 4, 7, 7.1, 9, 11, 19 and the income definitions. <https://laws-lois.justice.gc.ca/eng/acts/o-9/FullText.html>
- Income Tax Act s.180.2 (OAS recovery tax): <https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-180.2.html>; s.117.1 (indexation): <https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html>; s.118(8) (CPP and OAS excluded from pension income): <https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html>
- Office of the Chief Actuary, *Actuarial Report (32nd) on the Canada Pension Plan (Revised version)*, as at 31 December 2024, revised edition tabled 27 May 2026: Appendix A (plan provisions), section 6.1 and Appendix F (adjustment factors), Tables 1, 3 and 34. <https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/actuarial-report-32nd-canada-pension-plan-revised-version>
- Office of the Chief Actuary, *33rd Actuarial Report supplementing the Revised 32nd Actuarial Report* (Bill C-30), tabled 8 June 2026. <https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/33rd-actuarial-report-supplementing-revised-32nd-actuarial-report-canada-pension-plan>
- LEGISinfo, Bill C-30 (45-1), Royal Assent 2026-06-18, S.C. 2026, c. 22. <https://www.parl.ca/legisinfo/en/bill/45-1/c-30>
- Service Canada, CPP: How much you could receive (page dated 2026-10-13). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html>
- Service Canada, CPP payment amounts (2026-09-29). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html>
- Service Canada, CPP: Decide when to start (2026-10-02). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html>
- Service Canada, CPP amounts and the Consumer Price Index (2025-12-30). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/receive-benefits/consumer-price-index.html>
- Service Canada, CPP Statement of Contributions (2026-08-10). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/statement-contributions.html>
- Service Canada, Canadian Retirement Income Calculator (2025-11-25). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html>; FAQ (2019-03-01): <https://srv111.services.gc.ca/cpp/FAQ>
- Service Canada, OAS payment amounts (2026-09-29). <https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html>
- Service Canada, OAS benefit amount (2026-10-13). <https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/benefit-amount.html>
- Service Canada, OAS recovery tax (2026-09-29). <https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html>
- CRA, CPP contribution rates, maximums and exemptions (2026-11-09). <https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html>
- CRA, Second additional CPP contribution rates and maximums (2026-11-09). <https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html>
- Service Canada, Sharing your CPP pension (2025-06-18). <https://www.canada.ca/en/services/benefits/publicpensions/cpp/share-cpp.html>

Secondary write-ups were used only to locate the primaries above. They are the only support for the MSCA-estimate assumption flagged in the open questions.

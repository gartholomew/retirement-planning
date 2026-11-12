# BC tax rules for a retirement projection, and yearly figures

Research primer for ticket #4. Written 2026-11-11. Figures are for the **2026 tax year** unless a different year is named beside them. Every household in this document is fictional and every example figure is invented.

> **Draft status:** this is a working draft, pushed early and often. Sections marked _not yet sourced_ are listed under [Open questions and caveats](#open-questions-and-caveats) and are being filled in by later commits on this branch.

## Findings

- **Income tax is two separate calculations added together.** A BC resident pays federal tax on the federal brackets plus BC tax on the BC brackets, both applied to the same taxable income. For 2026 the federal rates are 14%, 20.5%, 26%, 29% and 33%, and the BC rates are 5.60%, 7.70%, 10.50%, 12.29%, 14.70%, 16.80% and 20.50% [F1][B1].
- **BC's lowest rate rose for 2026, from 5.06% to 5.60%** [B1]. BC credits are multiplied by the lowest BC rate, so their value rose with it [B2]. The federal lowest rate is 14% for 2026 [F1].
- **BC has frozen both its bracket thresholds and its credit amounts for the 2027 to 2030 tax years.** The BC government states that Budget 2026 "paused the indexation of the tax brackets for the 2027 to 2030 tax years" and "paused the indexation of basic personal tax credits for the 2027 to 2030 tax years"; indexation resumes for 2031 [B1][B2]. The 2026 values were indexed by 2.2% before the pause. A projection must hold BC thresholds and credit amounts at their 2026 dollar values for four years while federal ones keep rising.
- **Federal thresholds and credit amounts are indexed every January** to the Consumer Price Index. The 2026 increase was 2.0% [F2].
- **Tax is assessed per person, not per household.** Each partner has their own brackets and credits, so how income is divided between the partners changes the household's total tax. Pension income splitting lets one partner allocate up to 50% of eligible pension income to the other [F3]. Payments from a RRIF qualify from age 65; lump-sum RRSP withdrawals, CPP and OAS never qualify [F4].
- **The OAS recovery tax is a 15% surtax on net income above a threshold**, $95,323 for 2026 income. It is collected by reducing OAS payments in the following July-to-June period, so 2026 income drives payments from July 2027 to June 2028 [S1][F2].
- **Some figures need a finer key than a tax year.** OAS recovery is keyed by income year and collected in a July-to-June period [S1]; the maximum recovery thresholds are estimates until October of the year [S1].
- **The official yearly figures are published as web tables, not as data files** in the sources read so far: each is an HTML page a program could scrape, but none offers a structured download [F1][F2][B1][B2].

## Brackets and rates

A **tax bracket** is a range of taxable income taxed at one rate. Rates are **marginal**: each rate applies only to the slice of income inside its bracket, not to all income [F1]. **Net income** is total income less deductions such as RRSP contributions; it is the figure most benefit clawbacks test. **Taxable income** is net income less a few further deductions, and is what the brackets apply to. For most retirees the two are equal.

### Federal, 2026 tax year

| Taxable income | Rate |
| --- | --- |
| $0 to $58,523 | 14% |
| $58,523.01 to $117,045 | 20.5% |
| $117,045.01 to $181,440 | 26% |
| $181,440.01 to $258,482 | 29% |
| Over $258,482 | 33% |

Source: [F1], page dated 2026-06-25.

### BC, 2026 tax year

| Taxable income | Rate |
| --- | --- |
| $0 to $50,363 | 5.60% |
| $50,363.01 to $100,728 | 7.70% |
| $100,728.01 to $115,648 | 10.50% |
| $115,648.01 to $140,430 | 12.29% |
| $140,430.01 to $190,405 | 14.70% |
| $190,405.01 to $265,545 | 16.80% |
| Over $265,545 | 20.50% |

Source: [B1], last updated 2026-04-17. The federal page [F1] carries the same BC table. The province that applies is the one the person lives in on December 31 of the tax year [F1].

For comparison, the 2025 BC brackets had the same seven rates except the lowest, which was 5.06%, and thresholds of $49,279, $98,560, $113,158, $137,407, $186,306 and $259,829 [B1].

### How each is indexed

**Indexation** means raising dollar thresholds each year by an inflation factor so that inflation alone does not push people into higher brackets.

- **Federal:** bracket thresholds and most credit amounts rise on January 1 by a factor based on Statistics Canada's Consumer Price Index. The factor was 2.0% for 2026, 2.7% for 2025, 4.7% for 2024 and 6.3% for 2023 [F2].
- **BC:** thresholds and indexed credit amounts rise by the Consumer Price Index for BC "for the 12-month period ended on September 30 of the previous year". The factor was 2.8% for 2025 and 2.2% for 2026 [B1][B2].

### The BC freeze

BC Budget 2026 paused indexation for the 2027 to 2030 tax years; indexation resumes for 2031. The pause covers:

- the **bracket thresholds** [B1];
- the **basic personal tax credits**, which is the BC government's name for the table of credit amounts that includes the basic personal, spouse, age and disability amounts [B2];
- the **BC tax reduction credit** (see below) [B2].

The implementing legislation is Bill 2, the Budget Measures Implementation Act, 2026 [B2]. Consequences for a year-by-year projection:

- For tax years 2027 to 2030 the BC thresholds and amounts equal the 2026 values, in nominal dollars. In a projection that works in inflation-adjusted dollars, they shrink in real terms each year of the freeze, so the same real income pays more BC tax.
- The engine cannot apply one inflation assumption to every threshold. Each jurisdiction needs its own indexation rule per year, including "no change".

### Why this matters to a projection

Brackets set the marginal rate on every extra dollar of income, and so drive most drawdown decisions: whether to withdraw from an RRSP now or later, and which partner should receive income.

## Credits that matter in retirement

A **non-refundable tax credit** reduces tax owing but cannot reduce it below zero. Each is a dollar "amount" multiplied by a credit rate. BC states its rule directly: credits are "calculated by multiplying the base amount by the applicable percentage which is equal to the lowest personal income tax rate in effect for the year" [B2], so 5.60% for 2026.

| Amount | Federal 2026 [F2] | BC 2026 [B2] | BC indexed? [B2] |
| --- | --- | --- | --- |
| Basic personal amount | $16,452, falling to $14,829 at high incomes | $13,216 | Yes, paused 2027 to 2030 |
| Spouse or common-law partner amount, maximum | $16,452 | $11,317, reduced when the partner's income exceeds $1,132 | Yes, paused 2027 to 2030 |
| Age amount (65 or older at year end) | $9,208 | $5,927 | Yes, paused 2027 to 2030 |
| Net income above which the age amount is reduced | $46,432 | $44,119 | Yes, paused 2027 to 2030 |
| Pension income amount, maximum | $2,000 [F4] | $1,000 | No |
| Canada employment amount, maximum | $1,501 | none listed | n/a |

What each one is:

- **Basic personal amount:** the income everyone can earn before paying tax. The federal amount shrinks gradually from $16,452 to $14,829 for net incomes between the 29% and 33% bracket thresholds [F2].
- **Spouse or common-law partner amount:** a credit for supporting a partner with little or no income. It matters in years when one partner has almost no taxable income, for example after retiring early and before any pension starts.
- **Age amount:** an extra amount for people aged 65 or over at the end of the year, reduced as net income rises above its threshold [F2][B2]. The reduction makes it behave like an extra tax rate over a band of income.
- **Pension income amount:** a credit on the first $2,000 (federal) or $1,000 (BC) of **eligible pension income**. Neither figure is indexed [F4][B2]. Eligibility is the same test used for pension income splitting, described in the next section.
- **Transfers between spouses:** in BC, "if you're unable to use the age, pension or disability credits, these credits may be transferred to your spouse or common-law partner" [B2]. _Federal transfer rules not yet sourced._

**BC tax reduction credit.** A BC-only non-refundable credit for low net incomes. For 2026 the maximum is $690, reduced by 3.56% of net income above $25,570, reaching zero at $44,952. Budget 2026 raised it from $575 to $690 for 2026 to 2030 and paused its indexation for 2027 to 2030 [B2]. It matters in low-income years such as a gap between stopping work and starting benefits, and its phase-out adds 3.56 percentage points to the BC marginal rate inside that band.

_Not yet sourced:_ the federal credit rate, the reduction rate of each age amount, and the federal transfer rules. See Open questions.

## Pension income splitting

**Pension income splitting** is a joint election, made each year on the tax return, that moves part of one partner's eligible pension income onto the other partner's return. "You can allocate up to 50% of your eligible pension income to your spouse or common-law partner" [F3]. The election is made on Form T1032, filed with both returns. Both partners must be resident in Canada on December 31 and not living apart because of a breakdown in the relationship [F3]. No money actually moves: it is a tax-return allocation only.

**What is eligible, and from what age** [F4]:

| Recipient's age | Eligible pension income |
| --- | --- |
| Under 65 | Lifetime benefits from a registered pension plan. Other sources count only if received because a spouse or common-law partner died. |
| 65 or older | The above, plus payments from a RRIF, annuity payments from an RRSP, and similar annuity income, with no death condition. |

**Never eligible** [F4]: Old Age Security, Canada Pension Plan benefits, lump-sum RRSP withdrawals, death benefits and retiring allowances.

Why it matters to a projection:

- It is the main tool for evening out two partners' taxable incomes after 65. Because rates are marginal, a couple with equal incomes pays less in total than a couple with the same combined income divided unequally.
- The age-65 test creates a step change: income drawn from an RRSP before 65 cannot be split, while RRIF income from 65 can. For a household without an employer pension, splitting is unavailable before the year the transferring partner turns 65.
- The split amount is a choice each year, anywhere from zero to 50%. A projection can either search for the best fraction each year or apply a simple rule; that choice is a fidelity decision for a later ticket.
- CPP and OAS are excluded from this election. _CPP has its own separate sharing arrangement, not yet sourced here._

## Investment income

The federal indexation page confirms that half of a capital gain is taxable for 2026: it describes the lifetime capital gains deduction limit "since ½ of the capital gain is taxable" [F2].

**BC dividend tax credit, 2026:** 12% of the taxable amount of eligible dividends and 1.96% of the taxable amount of other than eligible dividends, unchanged from 2025 [B2].

_Not yet sourced:_ the dividend gross-up and federal dividend tax credit, interest, and the detail of capital gains. See Open questions.

## Interactions

### The OAS recovery tax

**Old Age Security (OAS)** is the federal pension paid from age 65 based on years of residence. The **OAS recovery tax**, often called the clawback, takes back OAS from people with higher incomes. The repayment is 15% of the amount by which net world income exceeds a threshold [S1].

| Recovery tax period | Based on income year | Minimum threshold | Maximum threshold, age 65 to 74 | Maximum threshold, age 75 and over |
| --- | --- | --- | --- | --- |
| July 2025 to June 2026 | 2024 | $90,997 | $148,451 | $154,196 |
| July 2026 to June 2027 | 2025 | $93,454 | $152,062 | $157,923 |
| July 2027 to June 2028 | 2026 | $95,323 | $155,320 | $161,320 |

Source: [S1], page dated 2026-09-29. The **minimum threshold** is where repayment starts. The **maximum threshold** is the income at which the whole pension has been repaid; it is higher from age 75 because the pension itself is higher. The page notes that the maximum thresholds are estimates from January to September and final from October to December.

Worked example from the source: with 2025 income of $100,000, the excess over $93,454 is $6,546, and 15% of that, $981.90, is repaid during July 2026 to June 2027 [S1].

Why it matters to a projection:

- Between the minimum and maximum thresholds, each extra dollar of net income costs 15 cents of OAS on top of ordinary tax. This is the largest single marginal-rate effect in retirement for a household with substantial registered savings.
- It is tested on each person's own net income, so pension income splitting can move income below the threshold.
- It needs two keys: the **income year** that determines the amount, and the **July-to-June period** in which payments are reduced. A projection that works in whole calendar years can charge the repayment to the income year and accept a timing error of six to eighteen months, or model the lag. That is a fidelity decision for a later ticket.

_Not yet sourced:_ how the repayment appears on a resident's tax return, and RRSP and RRIF withholding. See Open questions.

## While working

Two payroll figures for 2026 appear on the BC credits page because BC gives a credit for them: the maximum Employment Insurance premium is $1,123.07, and the maximum base Canada Pension Plan contribution that earns a credit is $3,519.45, at 4.95% of contributory earnings. "Only base CPP contributions are eligible for a tax credit" [B2].

_Not yet sourced:_ CPP and EI rates and earnings ceilings from the CRA, the enhanced and second CPP contributions, and 2027 figures. See Open questions.

## Materiality

_Not yet assessed._ See Open questions.

## Sources of yearly figures

| Source | What it publishes | Format | Could a program read it? |
| --- | --- | --- | --- |
| CRA, current-year rates and brackets [F1] | Federal brackets and rates, and every province's, for the current tax year | HTML tables, one page | By scraping; no structured download offered on the page |
| CRA, indexation adjustment page [F2] | The federal indexation factor and every indexed federal amount, for four tax years side by side | HTML tables, one page | By scraping; no structured download offered on the page |
| BC government, personal income tax rates [B1] | BC brackets and rates for the current and prior tax year, the BC indexation factor, and notices such as the freeze | HTML tables, one page | By scraping; no structured download offered on the page |
| BC government, basic personal income tax credits [B2] | Every BC credit amount for the current and prior tax year, whether each is indexed, the tax reduction credit, dividend tax credit rates | HTML tables, one page | By scraping; no structured download offered on the page |
| Service Canada, OAS recovery tax [S1] | Recovery thresholds by income year and recovery period, three periods at a time | HTML table, one page | By scraping; no structured download offered on the page |

_Not yet sourced:_ publication timing, payroll formula tables, forms, legislation and any machine-readable dataset. See Open questions.

## Open questions and caveats

Gaps in this draft, to be closed by later commits:

1. **Credit mechanics.** The federal credit rate for 2026, the reduction rate of the federal and BC age amounts, and the federal rules for transferring unused amounts between spouses.
2. **Investment income.** Dividend gross-up and federal dividend tax credit rates; the capital gains inclusion rate's own source page and the status of the previously proposed increase; interest.
3. **OAS recovery tax on a resident's return,** and CPP sharing between spouses.
4. **RRSP and RRIF withholding** rates and how they relate to final tax.
5. **Payroll deductions.** CPP and EI rates and maximums for 2026 from the CRA, and any 2027 announcements.
6. **Materiality** of each rule for a two-income household.
7. **Yearly figure sources.** When each source is published, and whether any official source is machine-readable.
8. **2027.** The federal indexation factor for 2027 was not on the indexation page when read (page dated 2026-03-12) [F2]. Any federal budget measures announced in 2026 have not been checked.
9. **Legislation.** The statutory indexation rules, federal and BC, have not been read. The BC freeze is cited to BC government web pages, not to the text of Bill 2.

Caveats on what is sourced:

- The pension income amount page [F4] was dated 2026-01-20 and describes the 2025 tax return. The $2,000 federal maximum is not an indexed amount, so it is taken to apply to 2026 as well.
- The eligibility table for pension income is condensed from a longer CRA table of slip boxes [F4]. A build should work from the CRA table, not from this summary.

## Sources

Federal:

- [F1] Canada Revenue Agency, "Current year tax rates and income brackets (2026)", page dated 2026-06-25. https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html
- [F2] Canada Revenue Agency, "Indexation adjustment for personal income tax and benefit amounts", page dated 2026-03-12. https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
- [F3] Canada Revenue Agency, "Pension income splitting", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html
- [F4] Canada Revenue Agency, "Line 31400 – Pension income amount", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html
- [S1] Service Canada, "Old Age Security pension recovery tax", page dated 2026-09-29. https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html

British Columbia:

- [B1] Province of British Columbia, "Personal income tax rates", last updated 2026-04-17. https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
- [B2] Province of British Columbia, "B.C. basic personal income tax credits", last updated 2026-04-20. https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic

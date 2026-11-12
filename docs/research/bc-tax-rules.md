# BC tax rules for a retirement projection, and yearly figures

Research primer for ticket #4. Written 2026-11-11. Figures are for the **2026 tax year** unless a different year is named beside them. Every household in this document is fictional and every example figure is invented.

> **Draft status:** this is a first draft, pushed early. Sections marked _not yet sourced_ are listed under [Open questions and caveats](#open-questions-and-caveats) and are being filled in by later commits on this branch.

## Findings

- **Income tax is two separate calculations added together.** A BC resident pays federal tax on the federal brackets plus BC tax on the BC brackets, both applied to the same taxable income. For 2026 the federal rates are 14%, 20.5%, 26%, 29% and 33%, and the BC rates are 5.60%, 7.70%, 10.50%, 12.29%, 14.70%, 16.80% and 20.50% [F1][B1].
- **BC's lowest rate rose for 2026, from 5.06% to 5.60%** [B1]. The federal lowest rate is 14% for 2026 [F1].
- **BC bracket thresholds are frozen for 2027 to 2030.** The BC government states that "Budget 2026 paused the indexation of the tax brackets for the 2027 to 2030 tax years. Indexation will resume for the 2031 and subsequent tax years." The 2026 thresholds were indexed by 2.2% (BC consumer price index) before the pause [B1]. A projection must therefore hold BC thresholds at their 2026 dollar values for four years while federal thresholds keep rising.
- **Federal thresholds and credit amounts are indexed every January** to the Consumer Price Index. The 2026 increase was 2.0% [F2].
- **Tax is assessed per person, not per household.** Each partner has their own brackets and credits, so how income is divided between the two partners changes the household's total tax. This is why the rules that move income or credits between partners matter to a projection.
- **Two federal figures claw back benefits as income rises** and so act as extra tax rates on a band of income: the Old Age Security (OAS) repayment threshold, $95,323 for 2026, and the age amount's net income threshold, $46,432 for 2026 [F2].
- **The official yearly figures are published as web tables, not as data files** in the three sources read so far: each is an HTML page a program could scrape but none offers a structured download [F1][F2][B1].

## Brackets and rates

A **tax bracket** is a range of taxable income taxed at one rate. Rates are **marginal**: each rate applies only to the slice of income inside its bracket, not to all income [F1]. **Taxable income** is total income less deductions such as RRSP contributions.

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
- **BC:** thresholds rise by the BC consumer price index. The factor for 2026 was 2.2% [B1].

### The BC freeze

BC Budget 2026 paused indexation of the BC brackets for the 2027 to 2030 tax years; indexation resumes for 2031 [B1]. Two consequences for a year-by-year projection:

- For tax years 2027 to 2030 the BC thresholds equal the 2026 values in the table above, in nominal dollars. In a projection that works in inflation-adjusted dollars, those thresholds shrink in real terms each year of the freeze, so the same real income pays more BC tax.
- The engine cannot apply one inflation assumption to every threshold. Each jurisdiction needs its own indexation rule per year, including "no change".

### Why this matters to a projection

Brackets set the marginal rate on every extra dollar of income, and so drive most drawdown decisions: whether to withdraw from an RRSP now or later, and which partner should receive income.

## Credits that matter in retirement

A **non-refundable tax credit** reduces tax owing but cannot reduce it below zero. Each is a dollar "amount" multiplied by a credit rate. The federal amounts for 2026 [F2]:

| Federal amount | 2026 | 2025 |
| --- | --- | --- |
| Basic personal amount, net income at or below the 29% threshold | $16,452 | $16,129 |
| Basic personal amount, net income at or above the 33% threshold | $14,829 | $14,538 |
| Spouse or common-law partner amount, maximum | $16,452 | $16,129 |
| Age amount | $9,208 | $9,028 |
| Net income threshold for the age amount | $46,432 | $45,522 |
| Canada employment amount, maximum | $1,501 | $1,471 |

The **basic personal amount** is the income everyone can earn before paying federal tax. It shrinks gradually for net incomes between the 29% and 33% bracket thresholds [F2]. The **age amount** is an extra amount for people aged 65 or over, reduced as net income rises above its threshold [F2].

_Not yet sourced:_ the credit rate applied to these amounts, the age amount's reduction rate, the pension income amount, transfers between spouses, and all BC equivalents. See Open questions.

## Pension income splitting

_Not yet sourced._ See Open questions.

## Investment income

The federal indexation page confirms that half of a capital gain is taxable for 2026: it describes the lifetime capital gains deduction limit "since ½ of the capital gain is taxable" [F2].

_Not yet sourced:_ dividends, interest and the detail of capital gains. See Open questions.

## Interactions

The **OAS repayment threshold** is the net income above which a person must repay part of their Old Age Security pension. It is $95,323 for 2026, up from $93,454 for 2025 [F2].

_Not yet sourced:_ the repayment rate and timing, and RRSP and RRIF withholding. See Open questions.

## While working

_Not yet sourced._ See Open questions.

## Materiality

_Not yet assessed._ See Open questions.

## Sources of yearly figures

| Source | What it publishes | Format | Could a program read it? |
| --- | --- | --- | --- |
| CRA, current-year rates and brackets [F1] | Federal brackets and rates, and every province's, for the current tax year | HTML tables, one page | By scraping; no structured download offered on the page |
| CRA, indexation adjustment page [F2] | The federal indexation factor and every indexed federal amount, for four tax years side by side | HTML tables, one page | By scraping; no structured download offered on the page |
| BC government, personal income tax rates [B1] | BC brackets and rates for the current and prior tax year, the BC indexation factor, and notices such as the freeze | HTML tables, one page | By scraping; no structured download offered on the page |

_Not yet sourced:_ publication timing, payroll formula tables, forms, legislation and any machine-readable dataset. See Open questions.

## Open questions and caveats

Gaps in this draft, to be closed by later commits:

1. **BC credits.** The BC basic personal amount, age amount, pension income amount and spouse amount for 2026; the rate BC applies to them; and whether the 2027 to 2030 freeze covers credit amounts as well as bracket thresholds.
2. **Credit mechanics.** The federal credit rate for 2026, the age amount's reduction rate, the pension income amount, and the transfer of unused amounts between spouses.
3. **Pension income splitting.** What income is eligible, from what age, and the limit.
4. **Investment income.** Dividend gross-up and dividend tax credit rates, federal and BC; the capital gains inclusion rate's source page and the status of the previously proposed increase; interest.
5. **OAS recovery tax.** The rate, the income year it is based on, and how it is collected.
6. **RRSP and RRIF withholding** rates and how they relate to final tax.
7. **Payroll deductions.** CPP and EI rates and maximums for 2026 and any 2027 announcements.
8. **Materiality** of each rule for a two-income household.
9. **Yearly figure sources.** When each source is published, and whether any official source is machine-readable.
10. **2027.** The federal indexation factor for 2027 was not on the indexation page when read (page dated 2026-03-12) [F2]. Any federal budget measures announced in 2026 have not been checked.
11. **Legislation.** The statutory indexation rules, federal and BC, have not been read.

## Sources

- [F1] Canada Revenue Agency, "Current year tax rates and income brackets (2026)", page dated 2026-06-25. https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html
- [F2] Canada Revenue Agency, "Indexation adjustment for personal income tax and benefit amounts", page dated 2026-03-12. https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
- [B1] Province of British Columbia, "Personal income tax rates", last updated 2026-04-17. https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
